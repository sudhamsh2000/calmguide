# Production Deployment

> **Status: decommissioned 2026-10-22.** The project has finished. The hosted
> stack described below has been shut down and nothing is served publicly.
> This document is kept so the stack can be stood up again from a fresh clone.
> For running on your own machine, see [Quick Start in the README](../README.md#quick-start).

## Topology

| Layer | Host | Source | Notes |
|---|---|---|---|
| Web app | Vercel (was `calmguide.vercel.app`) | `frontend/` | Auto-deployed from `main`. Built by Vercel itself, not `frontend/Dockerfile` (`next.config.ts` skips `standalone` output when `VERCEL` is set) |
| Backend API | Railway service `calmguide` (was `calmguide-production.up.railway.app`) | `backend/Dockerfile` (build context = repo root) | Runs `alembic upgrade head` then uvicorn on start |
| Database | Railway PostgreSQL with pgvector | --- | App data and the RAG vectors live in the same database |
| Test EHR | Railway services `openmrs` + `openmrs-db` (was `openmrs-production-5ae8.up.railway.app`) | Image `openmrs/openmrs-reference-application-3-backend:3.7.1`, MariaDB 10.11 | Optional. Fictional patients only. Reached from the API over Railway's private network |
| Mobile | Expo EAS (Android APK, `preview` channel) | `mobile/` | `eas.json` bakes the API URL into builds |

```
 Browser ──► Vercel (Next.js) ──► Railway: calmguide (FastAPI) ──► Railway Postgres + pgvector
 Android ──► EAS build/update  ──┘            │
                                              └──(private network)──► openmrs ──► openmrs-db
```

## Standing it up again

### 1. Database (Railway PostgreSQL)

Create a PostgreSQL service and enable pgvector once:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

### 2. Backend API (Railway)

- New service from this GitHub repo. Dockerfile path `backend/Dockerfile`, root directory = repo root (the Dockerfile copies both `backend/` and `rag/`).
- Expose port `8000` and generate a public domain.
- Variables (full list with comments in [`backend/.env.example`](../backend/.env.example)):

| Variable | Production value |
|---|---|
| `DATABASE_URL` | Railway Postgres URL with the driver changed to `postgresql+asyncpg://` |
| `RAG_PGVECTOR_DSN` | Same database, plain `postgresql://` |
| `RAG_OPENAI_API_KEY`, `OPENAI_API_KEY` | OpenAI key |
| `LLM_PROVIDER` / `OPENAI_MODEL` / `OPENAI_MULTILINGUAL_MODEL` | `openai` / `gpt-4o-mini` / `gpt-4o` |
| `CORS_ORIGINS` | The web app's origin, e.g. `https://<project>.vercel.app` |
| `CONVERSATION_ENCRYPTION_KEY` | 32 random bytes, base64. **Losing it makes stored conversations unreadable** |
| `ACCESS_CODE_HMAC_SECRET` | Random secret. Changing it invalidates every access and invite code |
| `JWT_SECRET_KEY` | ≥ 32 chars. Required for the facility (B2B) side |
| `ADMIN_API_KEY` | Leave unset unless admin endpoints are needed |
| `INVITE_CODE_REQUIRED` | `true` for private testing |
| `OPENMRS_*` | Only if step 4 is deployed (see below) |

- Populate the knowledge base once, from a machine that can reach the database:

```bash
RAG_PGVECTOR_DSN=<public postgres url> RAG_OPENAI_API_KEY=<key> python -m rag.pipeline
```

- Create invite codes: `python backend/scripts/generate_invite_codes.py --count 5` (run with the production `DATABASE_URL`).

> **SQLAlchemy is pinned to `>=2.0.36,<2.1`.** An unpinned rebuild once
> resolved to 2.1.1, which crash-looped production at `alembic upgrade head`.
> Move to 2.1 only as a deliberate upgrade with tests green.

### 3. Web app (Vercel)

- Import the repo, root directory `frontend/`, framework Next.js.
- Variable `NEXT_PUBLIC_API_URL=https://<backend public domain>`.
- Add the Vercel URL to the backend's `CORS_ORIGINS`.

> **Deploys are attributed to the commit author.** Vercel skips a build
> entirely (`TEAM_ACCESS_REQUIRED`, "Failed to deploy to Production", no build
> log) when the GitHub account that authored the commit has no seat on the
> Vercel team. This silently broke every push for 12 days once. Commit with an
> identity that has a seat:
>
> ```bash
> git config --local user.email "<id>+<username>@users.noreply.github.com"
> ```

### 4. Test EHR --- OpenMRS (optional)

Two services in the same Railway project, both with volumes:

- `openmrs-db`: MariaDB 10.11, `utf8mb4`.
- `openmrs`: image `openmrs/openmrs-reference-application-3-backend:3.7.1`, port 8080.

Gotchas this needed:

- `RAILWAY_RUN_UID=0` on `openmrs`, or it can't write its volume.
- Keep the Lucene index off the volume: in the start command, symlink `/openmrs/data/lucene` → `/tmp/lucene`. Lucene's per-commit `fsync` on the Railway volume hangs first-boot concept import. The index rebuilds after a redeploy.
- Add `tcpKeepAlive`, `connectTimeout` and `socketTimeout` to the JDBC URL in `/openmrs/data/openmrs-runtime.properties`. `OMRS_CONFIG_*` variables don't override that file after install.
- Set global property `referencedemodata.createDemoPatientsOnNextStartup=0` after the first boot so restarts don't add patients.
- First boot takes 30--45 minutes. Railway's CPU graph can read 0 while it works. Don't restart mid-import.

Then create an OpenMRS user `calmguide` with a read-only role, and set on the backend:

```
OPENMRS_ENABLED=true
OPENMRS_BASE_URL=http://openmrs.railway.internal:8080/openmrs
OPENMRS_USERNAME=calmguide
OPENMRS_PASSWORD=<password>
```

Seed the demo patient (prompts for the admin password; safe to re-run, vitals are dated relative to today):

```bash
cd backend
python scripts/seed_openmrs_frank.py --base-url https://<openmrs public domain>/openmrs --username admin
```

### 5. Mobile (Expo EAS)

- Update `EXPO_PUBLIC_API_URL` in [`mobile/eas.json`](../mobile/eas.json) (`preview` and `production` profiles) to the new backend URL. It still points at the decommissioned Railway URL.
- Build an APK: `cd mobile && npx eas-cli build --profile preview --platform android`.
- JS-only changes can ship to installed preview builds without a new APK. Clear the Metro cache and pass the URL explicitly, since a cached transform can drop it:

```bash
cd mobile
npm run prestart
EXPO_PUBLIC_API_URL=https://<backend public domain> npx eas-cli update --branch preview --environment preview --clear-cache --message "<what changed>"
```

Anything adding a native module needs a new APK build. See [mobile/README.md](../mobile/README.md) and [mobile-launch-checklist.md](mobile-launch-checklist.md).

## Decommission record (2026-10-22)

| What | Action |
|---|---|
| Local dev servers | Stopped |
| Vercel project | Deleted or paused from the Vercel dashboard |
| Railway project (API, Postgres, OpenMRS, MariaDB) | Deployments removed / project deleted from the Railway dashboard |
| Installed Android APKs | Stop working: they point at the decommissioned API |
| Secrets | Rotate or revoke the OpenAI key that production used |
