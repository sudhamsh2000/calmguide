# Integrating Google Fitbit via the Google Health API

**Status:** not built. The Care Profile shows a "Google Fitbit — Coming soon" row (`frontend/src/features/profile/ProfileView.tsx`). This document is the build guide.
**Written:** 2026-10-22, against Google Health API **v4** docs as of that date. Re-check the links in [Sources](#sources) before starting: the API is new and Google is still changing it.

---

## 0. Read this first

1. **Do not build on the legacy Fitbit Web API** (`api.fitbit.com`, `dev.fitbit.com` apps). Google ended support for it on **2026-09-30** and turns it off on **2026-10-30**. Anything built against it stops working within days.
2. **The replacement is the Google Health API** (`https://health.googleapis.com/v4/...`). It serves Fitbit, Pixel Watch and third-party device data through Google OAuth 2.0. It is a cloud REST API, not Health Connect. Health Connect is the on-device Android store and would be a separate, mobile-only integration.
3. **There is no sandbox.** Every call reads a real person's health data. Use a team member's own Fitbit/Google account for development, never a patient's.
4. **Access may be gated.** Google's August 2026 developer newsletter said it was "not onboarding new projects at this time". The setup docs now describe self-serve enablement in Cloud Console. Try step 1 below. If the API won't enable, request access via the [support page](https://developers.google.com/health/support) before writing any code.
5. **All `googlehealth.*` read scopes are sensitive health data.** An unverified app is capped at **100 users**, and its refresh tokens **expire after 7 days in Testing mode**. That is fine for demos, but production needs Google's OAuth verification plus a third-party security assessment ([app verification](https://developers.google.com/health/app-verification)). Budget weeks for that.

---

## 1. What CalmGuide should use it for

Keep it as narrow as the OpenMRS link: background context for the Moment Coach, never a diagnosis.

| Signal | Data type (URL form) | Why it matters for dementia caregiving |
|---|---|---|
| Last night's sleep (duration, wake-ups) | `sleep` | Poor or broken sleep commonly precedes agitation and sundowning |
| Steps today vs. 7-day average | `steps` (via `dailyRollUp`) | A sharp drop or spike flags pain, illness, or restlessness/wandering |
| Resting heart rate trend | `daily-resting-heart-rate` | A sustained rise can go with infection, pain, or distress. Route to "contact the doctor" |

Out of scope: intraday heart rate, ECG, location/GPS, and every write scope. Don't request them.

The coach sees a few PII-free lines, for example:

```
Wearable (Fitbit, last synced 2h ago):
- Sleep last night: 4h 50m, woke 6 times (7-night avg 6h 40m)
- Steps today so far: 1,120 (7-day avg 3,900)
- Resting heart rate: 78 bpm (7-day avg 66)
```

---

## 2. Google Cloud setup (one-time, ~30 min)

Use **separate Cloud projects for dev and prod** (Google requires this, since there is no sandbox).

1. Go to <https://console.cloud.google.com/> and create a project, e.g. `calmguide-health-dev`.
2. **APIs & Services → Library**: search **"Google Health API"** and click **Enable**.
3. **Google Auth Platform → Branding**: set app name "CalmGuide", support email, and privacy policy URL.
4. **Audience**: User type **External**, Publishing status **Testing**. Under **Test users** add every Google account that will connect (max 100).
5. **Data Access → Add or remove scopes**: filter the API column to "Google Health API" and add only:
   - `https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly` (steps)
   - `https://www.googleapis.com/auth/googlehealth.sleep.readonly` (sleep)
   - `https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly` (resting HR)
6. **Clients → Create client → Web application**. Add **Authorized redirect URIs**:
   - `http://localhost:8000/api/integrations/google-health/callback` (local backend)
   - `https://<railway-backend-host>/api/integrations/google-health/callback` (deployed)
7. Copy the **Client ID** and **Client Secret** into `backend/.env` (see §5). Never commit them.

**The person wearing the Fitbit must have linked it to a Google account** in the Fitbit / Google Health mobile app first. If not, `users.getIdentity` returns `400 ACCOUNT_NOT_LINKED` (see §4.3).

---

## 3. Smoke-test before writing code (~15 min)

Use the [OAuth 2.0 Playground codelab](https://developers.google.com/health/codelabs/make-your-first-api-call-using-oauth2-playground) with your own client ID/secret (gear icon → "Use your own OAuth credentials"; add `https://developers.google.com/oauthplayground` as a redirect URI on the client temporarily). Authorize the three scopes, then call:

```http
GET https://health.googleapis.com/v4/users/me/identity
GET https://health.googleapis.com/v4/users/me/dataTypes/sleep/dataPoints?filter=sleep.interval.civil_end_time%20%3E%3D%20%222026-10-21T12%3A00%3A00%22
POST https://health.googleapis.com/v4/users/me/dataTypes/steps/dataPoints:dailyRollUp
```

**Save the raw JSON responses** (with personal values edited) as test fixtures in `backend/tests/fixtures/google_health/`. The public docs don't fully specify every response shape, so the summarizer must be written against real responses, the same way `clinical_context.py` was written against real OpenMRS FHIR.

---

## 4. API reference (the parts CalmGuide needs)

Base URL: `https://health.googleapis.com`. Every call sends `Authorization: Bearer <access_token>`. `users/me` means the user who owns the token.

### 4.1 OAuth 2.0 (standard Google web-server flow)

| Step | Request |
|---|---|
| Authorize | `GET https://accounts.google.com/o/oauth2/v2/auth?client_id=…&redirect_uri=…&response_type=code&scope=<space-separated scopes>&access_type=offline&prompt=consent&state=<random>` |
| Exchange code | `POST https://oauth2.googleapis.com/token` form body: `code, client_id, client_secret, redirect_uri, grant_type=authorization_code`. Returns `access_token` (≈1 h), `refresh_token`, `scope` |
| Refresh | `POST https://oauth2.googleapis.com/token` form body: `refresh_token, client_id, client_secret, grant_type=refresh_token` |
| Revoke (unlink) | `POST https://oauth2.googleapis.com/revoke?token=<refresh_token>` |

Notes:
- `access_type=offline` is what gets you a refresh token. `prompt=consent` forces one on re-link.
- **Do not send `include_granted_scopes=true`.** Early adopters report it causing 403s on the data plane.
- After the callback, **check the returned `scope` string**. The user can untick scopes on the consent screen, so handle partial consent by showing only the sections you got.
- On mobile (Expo), open the consent screen in the **system browser** (`expo-web-browser`), never a WebView. Google blocks WebView OAuth.

### 4.2 Endpoints

| Purpose | Method + path |
|---|---|
| Identity / link check | `GET /v4/users/me/identity` → `healthUserId`, `legacyUserId` |
| List raw points | `GET /v4/users/me/dataTypes/{type}/dataPoints?filter=…&pageSize=…&pageToken=…` |
| Merged across devices | `GET /v4/users/me/dataTypes/{type}/dataPoints:reconcile` |
| Daily totals | `POST /v4/users/me/dataTypes/{type}/dataPoints:dailyRollUp` |
| Arbitrary windows | `POST /v4/users/me/dataTypes/{type}/dataPoints:rollUp` |
| Paired devices | `GET /v4/users/me/pairedDevices` |

Paginate with `pageSize` / `pageToken`, and follow `nextPageToken` until empty.

**Filters** use AIP-160 syntax and must be URL-encoded. The field depends on the record kind:

| Kind | Filter field | Example |
|---|---|---|
| Interval (`steps`) | `steps.interval.civil_start_time` / `.start_time` | `steps.interval.start_time >= "2026-10-21T00:00:00Z" AND steps.interval.start_time < "2026-10-22T00:00:00Z"` |
| Session (`sleep`) | `sleep.interval.civil_end_time` / `.end_time` | `sleep.interval.civil_end_time >= "2026-10-21T12:00:00" AND sleep.interval.civil_end_time < "2026-10-22T12:00:00"` |
| Daily (`daily-resting-heart-rate`) | `daily_resting_heart_rate.date` | *Inferred from Google's `{type}.date` rule, not shown in a doc example. Verify in §3.* |

Hyphenated names go in URLs (`daily-resting-heart-rate`). Underscored names go in filters and rollup `dataType` fields (`daily_resting_heart_rate`).

**Steps for the last 7 days** (`dailyRollUp`, results newest first):

```json
POST /v4/users/me/dataTypes/steps/dataPoints:dailyRollUp
{
  "range": {
    "start": {"date": {"year": 2026, "month": 10, "day": 15}, "time": {"hours": 0, "minutes": 0, "seconds": 0, "nanos": 0}},
    "end":   {"date": {"year": 2026, "month": 10, "day": 21}, "time": {"hours": 23, "minutes": 59, "seconds": 59, "nanos": 0}}
  },
  "windowSizeDays": 1
}
→ {"rollupDataPoints": [{"civilStartTime": {…}, "civilEndTime": {…}, "steps": {"countSum": "3822"}}, …]}
```

`countSum` is a **string**, so parse it. Rollup range limits: steps 90 days, heart-rate 14 days. `sleep` and `daily-resting-heart-rate` don't support rollups, so use `list` (or `reconcile`).

### 4.3 Errors to handle

| Response | Meaning | CalmGuide behaviour |
|---|---|---|
| `400 ACCOUNT_NOT_LINKED` on `getIdentity` | Fitbit not yet linked to Google Health | Don't store the link. Tell the caregiver to open the Fitbit app and link the Google account first |
| `401` | Access token expired | Refresh once and retry |
| `invalid_grant` on refresh | Revoked, or 7-day Testing-mode expiry | Mark link `reauth_needed` and show "Reconnect Fitbit" on the Care Profile |
| `403` | Scope not granted | Drop that section from the summary |
| `429` / `5xx` / timeout | Rate limit or outage | Summary `unavailable`. The coach carries on without it |

Google hasn't published rate limits. Cache aggressively (§6) so a chat turn never calls the API more than once.

---

## 5. Backend changes

The pieces mirror the OpenMRS integration on purpose (`app/services/openmrs_client.py`, `app/services/clinical_context.py`, `app/routers/clinical_link.py`). Read those first.

### 5.1 Config: `app/config.py` + `backend/.env.example`

```python
# Google Health API (Fitbit) wearable context for the Moment Coach. Off by default.
GOOGLE_HEALTH_ENABLED: bool = False
GOOGLE_HEALTH_CLIENT_ID: str = ""
GOOGLE_HEALTH_CLIENT_SECRET: str = ""
GOOGLE_HEALTH_REDIRECT_URI: str = ""  # …/api/integrations/google-health/callback
GOOGLE_HEALTH_TIMEOUT_SECONDS: float = 1.5
GOOGLE_HEALTH_CACHE_TTL_SECONDS: int = 900
```

The commented-out block is already in `backend/.env.example`.

### 5.2 Data model: Alembic migration

- Reuse **`clinical_links`** with `source = "google_health"` (fits `VARCHAR(20)`; the `UQ(profile_id, source)` constraint already allows one per profile). `external_ref` = the encrypted **`healthUserId`** from `getIdentity`.
- Add a new table **`clinical_link_credentials`** (1:1 with `clinical_links.id`, `ON DELETE CASCADE`):
  `refresh_token TEXT` (**AES-256-GCM encrypted** via `app.services.crypto.encrypt`), `granted_scopes TEXT`, `token_status VARCHAR(20)` (`ok` / `reauth_needed`). Never store the access token; keep it in memory only.
- Profile erasure must delete both rows **and** call the revoke endpoint. Extend the existing erasure path that already deletes the OpenMRS link.

### 5.3 Client: `app/services/google_health_client.py`

A thin `httpx.AsyncClient` wrapper on `app.state.google_health` (created in `main.py` lifespan only when enabled, like `app.state.openmrs`):

```python
class GoogleHealthUnavailable(Exception): ...
class GoogleHealthReauthNeeded(Exception): ...
class GoogleHealthNotLinked(Exception): ...   # 400 ACCOUNT_NOT_LINKED

class GoogleHealthClient:
    BASE = "https://health.googleapis.com/v4/users/me"

    async def exchange_code(self, code: str) -> TokenSet: ...
    async def access_token(self, link_id: str, refresh_token: str) -> str: ...  # cached until ~5 min before expiry
    async def revoke(self, refresh_token: str) -> None: ...
    async def get_identity(self, token: str) -> dict: ...
    async def steps_daily(self, token: str, start: date, end: date) -> list[dict]: ...
    async def sleep_sessions(self, token: str, since: datetime) -> list[dict]: ...
    async def resting_hr(self, token: str, since: date) -> list[dict]: ...
```

Rules carried over from OpenMRS: **never log response bodies or tokens**, one shared timeout budget, and map every transport failure to `GoogleHealthUnavailable`.

### 5.4 Router: `app/routers/wearable_link.py`

Same access-code auth as `/profiles/{access_code}/clinical-link`. All routes return `404 FEATURE_DISABLED` when `GOOGLE_HEALTH_ENABLED` is off, which keeps the UI row on "Coming soon".

| Route | Does |
|---|---|
| `POST /api/profiles/{code}/wearable-link/start` | Creates a random `state` (store `state → profile_id` server-side with a 10-min TTL) and returns the Google authorize URL. **Never put the access code in `state` or any URL.** |
| `GET /api/integrations/google-health/callback?code&state` | Looks up and deletes `state`, exchanges the code, calls `getIdentity`, stores the link + encrypted refresh token, warms the cache, then redirects to the Care Profile with `?fitbit=linked` (or `?fitbit=error&reason=not_linked`) |
| `GET /api/profiles/{code}/wearable-link` | Status: linked/not, `last_synced_at`, `token_status`, granted sections |
| `POST /api/profiles/{code}/wearable-link/test` | Fetches the summary, returns section counts |
| `DELETE /api/profiles/{code}/wearable-link` | Revokes the token at Google and deletes rows |

### 5.5 Summary: `app/services/wearable_context.py`

Mirror `clinical_context.py`: a `WearableSummary` dataclass (`status`, `sleep_last_night`, `steps_today`, `steps_7d_avg`, `resting_hr`, `resting_hr_7d_avg`, `synced_at`), `get_wearable_summary(...)` that **never raises**, a per-profile in-process **stale-while-revalidate** cache (`GOOGLE_HEALTH_CACHE_TTL_SECONDS`), and capped plain-text lines. Fitbit sync lags. Data is only as fresh as the wearer's last phone sync, so always show "last synced X ago" and never present it as live.

### 5.6 Coach: `app/routers/coach.py`

Add a fourth branch to the existing gather, **after Safety Gate v2 has allowed the LLM** (same place the OpenMRS link row is read):

```python
rag_context, _db_ctx, clinical, wearable = await asyncio.gather(
    _rag_pipeline(), _db_context(), _clinical_context(), _wearable_context()
)
```

Then add a `wearable` block to `app/prompts/coach_system.jinja2` with instructions: treat it as background, use it to ask better questions ("Did she sleep badly last night?"), route unusual heart-rate or activity changes to "contact the doctor", and **never** diagnose from wearable data.

### 5.7 Tests (required before enabling anywhere)

- `tests/test_google_health_integration.py`: mirror `tests/test_openmrs_integration.py`. **EMERGENCY/HIGH turns never touch Google Health**, checked against every short-circuited case in the safety regression set.
- Summarizer unit tests from the §3 fixtures, including partial scopes, empty days, and `countSum` as a string.
- Router tests: feature-off returns 404, invalid/expired `state` is rejected, `ACCOUNT_NOT_LINKED` stores nothing, and unlink calls revoke.

---

## 6. Frontend + mobile

- **Web** (`ProfileView.tsx`): replace the static Fitbit row with a `FitbitConnection` component modelled on `OpenMRSConnection`. "Connect" calls `/wearable-link/start`, then `window.location.assign(url)`. On return, read `?fitbit=`. States: coming soon (404 FEATURE_DISABLED), not connected, connected (last synced), reconnect needed.
- **Mobile** (Expo): `WebBrowser.openAuthSessionAsync(url, redirect)`. The backend callback redirects to the app's deep link instead of the web profile. Mobile has no OpenMRS row yet either (see `docs/DEFERRED.md`).
- **Strings**: add keys to `locales/{en,es,hi}/profile.json` **and** `mobile/locales/{en,es,hi}/profile.json`. CalmGuide ships those three languages only.
- Consent copy must say plainly what is read (sleep, steps, resting heart rate), that it is used only to give better suggestions, and how to disconnect.

---

## 7. Webhooks (phase 2, optional)

Pull-on-chat with caching is enough for the coach. If you later want proactive features (for example, a "rough night" banner on the morning check-in), use Google's project-level webhooks:

1. `POST /v4/projects/{project}/subscribers?subscriberId=calmguide` with `endpointUri` (HTTPS), `subscriberConfigs: [{dataTypes: ["sleep","steps"], subscriptionCreatePolicy: "AUTOMATIC"}]`, `endpointAuthorization: {secret: …}`.
2. Google verifies the endpoint at creation: an authorized `{"type":"verification"}` POST must get `200`, and an unauthenticated one must get `401/403`.
3. Notifications carry `healthUserId`, `dataType`, `operation` (`UPSERT`/`DELETE`) and time `intervals`, but **no health values**. Reply `204` immediately, then evict/refresh that user's cache asynchronously.
4. Verify both the `Authorization` secret **and** the `GOOGLE-HEALTH-API-SIGNATURE` (ECDSA P-256; use Tink's `PublicKeyVerify` with Google's published keyset; keys rotate every 30 days).

---

## 8. Rollout checklist

- [ ] Cloud project created, Google Health API enabled (or access requested)
- [ ] Consent screen in Testing, 3 read scopes, team test users added
- [ ] Playground smoke test done, fixtures saved
- [ ] Migration + client + router + summary + coach branch + tests merged with `GOOGLE_HEALTH_ENABLED=false`
- [ ] Enabled on dev only. Reconnect at least weekly (7-day Testing-mode token expiry)
- [ ] Clinicians review coach replies that use wearable context (same verification workflow as OpenMRS: `docs/clinical-evaluation/CLINICIAN_VERIFICATION_WORKFLOW.md`)
- [ ] Before real users: privacy policy updated, OAuth verification + security assessment submitted, separate prod Cloud project

---

## Sources

- Google Health API overview: <https://developers.google.com/health>
- Setup: <https://developers.google.com/health/setup>
- Scopes: <https://developers.google.com/health/scopes>
- REST reference: <https://developers.google.com/health/reference/rest>
- Data types: <https://developers.google.com/health/data-types>
- Filters: <https://developers.google.com/health/filters>
- Aggregate data (rollups): <https://developers.google.com/health/aggregate-data>
- Webhooks: <https://developers.google.com/health/webhooks>
- Migration from the Fitbit Web API: <https://developers.google.com/health/migration>
- App verification: <https://developers.google.com/health/app-verification>
- Developer newsletter (Aug 2026, onboarding status): <https://developers.google.com/health/newsletters>
