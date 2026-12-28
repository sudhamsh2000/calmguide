# CalmGuide

Multilingual AI companion for dementia caregivers.

CalmGuide helps family caregivers (typically 55–70 years old) and care-facility staff
through difficult dementia-related moments. A caregiver describes what is happening,
and the **Moment Coach** replies in four parts:

1. **Right Now** — immediate, concrete steps, ending with a "Quick check:" for the most likely unmet need
2. **Why This Is Happening** — explained in terms of the patient's disease stage and history
3. **What NOT to Do** — common, counter-intuitive mistakes
4. **When to Call for Help** — specific escalation criteria

Every message passes a deterministic safety gate first: emergencies get a fixed 911 / 988
screen and never reach the AI.

> **Project status: finished. Production was decommissioned on 2026-10-22.** The final
> report was delivered on 30 Sep and the final demo given on 21 Oct. Nothing is hosted any
> more (web app, API, database and OpenMRS test EHR are shut down, and installed Android
> builds no longer reach a server); everything runs on your own machine.
> CalmGuide has **not** been clinically validated; see [Project status and handoff](#project-status-and-handoff).

| I want to… | Go to |
|---|---|
| Run it locally | [Local setup](#local-setup): one command with Docker, or each piece by hand |
| Deploy it again | [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): topology, every variable, redeploy steps and gotchas |
| Understand how it works | [ARCHITECTURE.md](ARCHITECTURE.md) and [docs/SAFETY_ARCHITECTURE.md](docs/SAFETY_ARCHITECTURE.md) |
| Find a report or document | [docs/README.md](docs/README.md) |

## Contents

- [Screenshots](#screenshots)
- [Where it ran](#where-it-ran)
- [Features](#features)
- [Architecture](#architecture)
- [Repository layout](#repository-layout)
- [Local setup](#local-setup)
- [Configuration reference](#configuration-reference)
- [Common tasks](#common-tasks)
- [Testing and code quality](#testing-and-code-quality)
- [Deployment](#deployment)
- [Clinical evaluation](#clinical-evaluation)
- [Project status and handoff](#project-status-and-handoff)
- [Documentation](#documentation)

## Screenshots

| Moment Coach (web) | Moment Coach (mobile) | Care Profile |
|---|---|---|
| ![Moment Coach guidance](docs/screenshots/03-moment-coach-guidance.png) | ![Moment Coach on mobile](docs/screenshots/04-moment-coach-mobile.png) | ![Care Profile](docs/screenshots/06-care-profile.png) |

More in [docs/screenshots/](docs/screenshots/) (landing page, home, incidents, practice,
journey, facility portal), taken before production was shut down. All on fictional demo data.

## Where it ran

Until 2026-10-22: web on Vercel, API on Railway (Docker, `backend/Dockerfile`),
PostgreSQL + pgvector on Railway, a test OpenMRS 3.7.1 on Railway with fictional patients
only, and an Android APK distributed outside the Play Store with EAS over-the-air updates.
All of it is shut down. [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) records the topology and
how to stand it up again.

## Features

| Feature | What it does |
|---|---|
| **Moment Coach** | Streaming four-part guidance, personalised with the patient's stage, behaviours, calming strategies, incident history and (optionally) health record. Voice input on web and mobile |
| **Safety Gate v2** | Deterministic regex gate + heuristic fallback classifier, combined into one `RiskLevel` + `SafetyAction` decision that runs before RAG, the database reads and the LLM. Covers life threat, self-harm, caregiver-harm risk, elder abuse/neglect, breathing, consciousness, falls, acute change and medication risk in all three languages. Regression-tested against a fixed 129-case corpus and a red-team harness |
| **Emergency alert** | A 911-level decision opens a full-screen red alert with a large call button (112 + ARDSI for Hindi, 911 + Alzheimer's Association helpline otherwise). Web plays a short attention tone; mobile uses a haptic |
| **Response guard** | Checks every reply (medication dosing, wrong language/script, disrespectful phrasing) and repairs or replaces it before the caregiver sees it |
| **RAG grounding** | 41 pages (231 chunks) from the Alzheimer's Association, Mayo Clinic, HelpGuide, Family Caregiver Alliance and CDC, retrieved by hybrid vector + keyword search |
| **Health record link (OpenMRS)** | Optional. A Care Profile can be linked to an OpenMRS patient; on normal-risk messages the coach also sees a capped, PII-free summary (conditions, recently started conditions, medication names, allergies, 14-day vitals). It changes *when to call the doctor*, never what the diagnosis is. Emergency messages never touch it. Web and mobile |
| **Read-aloud** | Neural TTS (OpenAI `gpt-4o-mini-tts`) with device-voice fallback and an auto-speak setting. On web, speech starts with the first sentence while the reply is still streaming |
| **Behavioural memory** | Incidents (captured from coach sessions, verified by the caregiver), pattern detection, Tonight's Outlook, cross-patient strategy learning |
| **Learn / Practice** | Interactive scenario practice between difficult moments |
| **Daily Check-In** | Caregiver wellbeing check and behaviour log, with a progress chart (web) |
| **Facility portal (B2B)** | Staff accounts with PIN/JWT auth, resident assignment, incidents, trends and admin reports under `/api/facilities/*` |
| **Three languages** | English, Spanish, Hindi: UI, AI replies and safety copy. Spanish and Hindi safety copy is awaiting professional native review ([locales/REVIEW_STATUS.md](locales/REVIEW_STATUS.md)) |
| **Privacy** | Patient names stay on the device. The server stores clinical context only, linked by hashed access codes, encrypted with AES-256-GCM. `DELETE /api/profiles/{code}` erases a profile and everything linked to it |
| **Session timeout (web)** | Sign-out after 30 min idle or 12 h total |
| **Offline awareness** | Offline banners and distinct offline errors on web and mobile; `/health` reports DB, LLM availability, latency and safety counters |

## Architecture

```
Browser (Next.js) / Android (Expo)      Backend (FastAPI)                     External
┌────────────────────────┐   SSE   ┌──────────────────────────┐        ┌──────────────┐
│ Moment Coach, Care     │◄────────│ 1. Safety Gate v2        │        │ OpenAI /     │
│ Profile, Check-In,     │────────►│    (EMERGENCY/HIGH stop  │───────►│ Anthropic    │
│ Learn, Facility portal │  REST   │     here: fixed screen)  │◄───────│ LLM + TTS    │
└────────────────────────┘         │ 2. In parallel:          │        └──────────────┘
                                   │    RAG · DB context ·    │  FHIR  ┌──────────────┐
                                   │    OpenMRS summary       │───────►│ OpenMRS      │
                                   │ 3. Prompt → LLM stream   │◄───────│ (optional,   │
                                   │ 4. Response guard        │   R4   │  read-only)  │
                                   └────────────┬─────────────┘        └──────────────┘
                                                │
                                   ┌────────────▼─────────────┐
                                   │ PostgreSQL 16 + pgvector │
                                   │ profiles · conversations │
                                   │ incidents · rag_chunks … │
                                   └──────────────────────────┘
```

[ARCHITECTURE.md](ARCHITECTURE.md) has the detailed data flows: Moment Coach turn,
OpenMRS clinical context and its cache, RAG pipeline, schema, privacy model,
encryption, feedback loop, pattern detection, i18n, mobile and deployment.
[docs/SAFETY_ARCHITECTURE.md](docs/SAFETY_ARCHITECTURE.md) covers the safety gate.

**Tech stack**

| Layer | Technology |
|---|---|
| Web | Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS, next-intl |
| Mobile | Expo SDK 55 (React Native), expo-router, react-i18next, EAS Build/Update |
| Backend | Python 3.11+, FastAPI, async SQLAlchemy 2.0 (pinned `<2.1`), Pydantic v2, Alembic, APScheduler |
| Database | PostgreSQL 16 + pgvector (asyncpg) |
| AI | OpenAI `gpt-4o-mini` (English) / `gpt-4o` (Spanish, Hindi) by default, or Anthropic Claude; `text-embedding-3-large` for RAG |
| Testing | pytest-asyncio, Vitest + React Testing Library, Jest + RNTL |

## Repository layout

```
calmguide/
├── backend/            FastAPI app
│   ├── app/
│   │   ├── routers/    API endpoints (coach, profile, clinical_link, incidents, facility_*, …)
│   │   ├── services/   safety_gate, safety_classifier, safety_decision, response_guard,
│   │   │               prompt, llm, openmrs_client, clinical_context, speech, crypto, …
│   │   ├── prompts/    Jinja2 system prompts (coach_system.jinja2 is the Moment Coach)
│   │   ├── models/     SQLAlchemy models        schemas/  Pydantic schemas
│   │   └── config.py   Settings (cached: restart after editing .env)
│   ├── alembic/        Migrations
│   ├── scripts/        Seeding, invite codes, OpenMRS seed, clinician packets
│   └── tests/          pytest suite; tests/evaluation/ holds the live validation harness
├── frontend/           Next.js web app (src/app/[locale]/…, src/features/…, src/lib/api.ts)
├── mobile/             Expo app (src/app/ is the navigation tree) — see mobile/README.md
├── rag/                Ingestion pipeline (scrape → chunk → embed → store) + retrieval — see rag/README.md
├── locales/            SOURCE OF TRUTH for translations (en, es, hi)
├── docs/               All other documentation — see docs/README.md
├── design/             Design references, logos, design log
├── docker-compose.yml  Local stack: db (pgvector) + backend + web
├── Makefile            Local run shortcuts — `make help`
└── ARCHITECTURE.md     System design and data flows
```

Two rules this layout depends on:

- **Translations are edited only in the root `locales/`.** `frontend/locales/`
  (gitignored) and `mobile/locales/` (tracked) are generated copies, overwritten on
  every `npm run dev` / `npm start` / build.
- **The backend imports only `rag.retrieve` and `rag.vectorstores`.** Scraping
  dependencies live in `rag/requirements.txt`, so ingestion stays an offline job.

## Local setup

### Prerequisites

- Docker and Docker Compose
- Python 3.11+ and Node.js 20.9+ (for the by-hand path, tests and mobile)
- An OpenAI API key (or an Anthropic key with `LLM_PROVIDER=anthropic`)

### Option A — everything in Docker (one command)

```bash
cp backend/.env.example backend/.env     # then set the variables below
make up                                  # = docker compose up --build
```

| Service | URL |
|---|---|
| Web app | http://localhost:3000 |
| API (interactive docs at `/docs`) | http://localhost:8000 |
| PostgreSQL + pgvector | `localhost:5432`, user/password/database `calmguide` |

Migrations run automatically and the backend reloads on code changes. The web container
is a production build, so run `make up` again after frontend changes (or use Option B).
`make down` stops everything; `make clean` also deletes the database volume.

### Option B — each piece by hand (hot reload)

```bash
make db             # PostgreSQL + pgvector in Docker
make setup          # backend .venv + pip install, frontend npm install, copies the .env examples
make backend        # terminal 1: migrations + uvicorn on :8000
make frontend       # terminal 2: next dev on :3000
```

`make help` lists every target. Without make:

```bash
docker compose up -d db

cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt -r ../rag/requirements.txt
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000   # 0.0.0.0 so a phone on your LAN can reach it

cd ../frontend
cp .env.local.example .env.local         # NEXT_PUBLIC_API_URL=http://localhost:8000
npm install && npm run dev
```

### Required settings in `backend/.env`

| Variable | Value |
|---|---|
| `OPENAI_API_KEY` | Your key (also set `RAG_OPENAI_API_KEY` for the knowledge base) |
| `CONVERSATION_ENCRYPTION_KEY` | `python3 -c "import secrets,base64; print(base64.b64encode(secrets.token_bytes(32)).decode())"` |
| `JWT_SECRET_KEY` | `python3 -c "import secrets; print(secrets.token_urlsafe(48))"` (needed for the facility portal) |
| `INVITE_CODE_REQUIRED` | `false` for local use, or keep `true` and run `make invite` for a code |

Check the API at http://localhost:8000/health. The full, always-current API reference is
FastAPI's interactive docs at http://localhost:8000/docs; the Moment Coach endpoint is
`POST /api/coach/chat` (SSE).

### Demo data (recommended)

```bash
cd backend && .venv/bin/python scripts/seed_demo.py
```

Creates two family profiles and a fictional memory-care facility with staff, residents
and incidents, and prints every access code and PIN. See [docs/demo-data.md](docs/demo-data.md).
Set `SEED_OWNER_PASSWORD` and `SEED_ADMIN_PASSWORD` before seeding any shared database;
the defaults are public.

### Knowledge base (RAG, recommended)

Without it the coach still works, but from the model's own knowledge instead of the
source pages. With the database up and `RAG_OPENAI_API_KEY` set in `backend/.env`:

```bash
make rag            # enables pgvector, then python -m rag.pipeline
```

Pipeline options and other vector stores: [rag/README.md](rag/README.md).

### Mobile (optional)

```bash
cp mobile/.env.example mobile/.env       # EXPO_PUBLIC_API_URL=http://<your LAN IP>:8000 for a physical phone
make mobile                              # = cd mobile && npm install && npx expo start
```

`localhost` only works in a simulator on the same machine. Local APK builds (JDK 17) are in
[mobile/README.md](mobile/README.md). `mobile/eas.json` still points release builds at the
decommissioned API; change it before building (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#5-mobile-expo-eas)).

## Configuration reference

All backend settings are in [backend/.env.example](backend/.env.example), with
comments. The ones you are most likely to change:

| Variable | Default | Purpose |
|---|---|---|
| `LLM_PROVIDER` | `openai` | `openai` or `anthropic` |
| `OPENAI_MODEL` / `OPENAI_MULTILINGUAL_MODEL` | `gpt-4o-mini` / `gpt-4o` | English vs. Spanish/Hindi replies |
| `ANTHROPIC_MODEL` | `claude-sonnet-4-20250514` | Used when `LLM_PROVIDER=anthropic` |
| `CONVERSATION_ENCRYPTION_KEY` | — | AES-256-GCM key. **Losing or changing it makes stored data unreadable** |
| `ACCESS_CODE_HMAC_SECRET` | falls back to the encryption key | Changing it invalidates every access and invite code |
| `JWT_SECRET_KEY` | — | Facility staff auth; without it the facility portal fails closed |
| `INVITE_CODE_REQUIRED` | `true` | Gate sign-up behind invite codes |
| `TTS_ENABLED` | `false` | Neural read-aloud (billed per character); off = device voice |
| `OPENMRS_ENABLED` + `OPENMRS_*` | `false` | Health-record link. Use a read-only OpenMRS account |
| `RATE_LIMIT_PER_MINUTE` | `30` | Per-IP, per-process limit on LLM and speech endpoints |
| `DATA_RETENTION_DAYS` | unset (keep) | Conversation retention |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated allowed origins |

Web: `NEXT_PUBLIC_API_URL`. Mobile: `EXPO_PUBLIC_API_URL` (`mobile/.env` locally,
`mobile/eas.json` for release builds).

`backend/app/config.py` is cached, so restart the server after editing `.env`.

## Common tasks

### Generate invite codes

```bash
make invite                                                         # one local code
cd backend && .venv/bin/python scripts/generate_invite_codes.py --count 5 --label "pilot"
```

Codes are printed once and stored only as hashes.

### Add or change a translation

Edit `locales/<lang>/<namespace>.json` (never the copies under `frontend/` or
`mobile/`), keep all three languages in step, and update
[locales/REVIEW_STATUS.md](locales/REVIEW_STATUS.md) if safety copy changed.

### Change the Moment Coach prompt

The prompt is `backend/app/prompts/coach_system.jinja2`. A test enforces a token budget
(about 5,150 tokens). After a change, run the backend tests and a small live
validation run (see [Clinical evaluation](#clinical-evaluation)): reading the prompt is
not enough to know what the model will do.

### Change the safety gate

Patterns are in `backend/app/services/safety_gate.py` and `safety_classifier.py`;
routing is in `safety_decision.py`. Every fix gets a new case in the regression corpus
(`backend/tests/data/safety_gate_v2_regression.jsonl`), added through the generator and
reviewed by diff, never regenerated wholesale — the procedure is in
[docs/SAFETY_REGRESSION_DATASET.md](docs/SAFETY_REGRESSION_DATASET.md). Then run
`.venv/bin/python -m pytest -q -k safety`.

### Use the OpenMRS health-record link

The hosted test OpenMRS was shut down with the rest of production. The integration is off
by default (`OPENMRS_ENABLED=false`) and CalmGuide behaves normally without it. To use it:

1. Run any OpenMRS 3.x instance (for example the `openmrs/openmrs-reference-application-3-backend:3.7.1`
   image) and create a read-only user for CalmGuide.
2. Set `OPENMRS_ENABLED=true`, `OPENMRS_BASE_URL` (ending in `/openmrs`), `OPENMRS_USERNAME`
   and `OPENMRS_PASSWORD` in `backend/.env`, and restart the backend.
3. Seed the fictional demo patient Frank Kowalski. Vitals and recent conditions are dated
   relative to the run day (fever, urinary frequency and poor fluid intake land on the day
   before), so re-run it before each demo. It prompts for the admin password and is safe to re-run:

   ```bash
   cd backend
   .venv/bin/python scripts/seed_openmrs_frank.py --base-url http://localhost:8080/openmrs --username admin
   ```

4. In the app: Care Profile → Connected services → OpenMRS → **Connect** → paste Frank's
   patient ID → confirm **Link to Frank?** **Test connection** shows what was found.

Hosting it, and the Railway settings it needed, are in
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#4-test-ehr-----openmrs-optional).

## Testing and code quality

| Suite | Command (`make test` runs all three) | Result on 22 Oct 2026 |
|---|---|---|
| Backend | `cd backend && .venv/bin/python -m pytest -q` | **1,890 passed** |
| Web | `cd frontend && npx vitest run` | **303 passed**, 1 skipped |
| Mobile | `cd mobile && npx jest` | **44 passed** |

Backend tests run on SQLite with a test API key and mocked LLM/OpenMRS calls, so they
need neither the database nor real keys. The safety tests include the regression
corpus, red-team recall/specificity floors, and the guarantee that emergency turns never
call OpenMRS.

**Formatting.** Prettier (TypeScript, JSON, CSS, Markdown; `.prettierrc.json`) and Ruff
(Python; `ruff.toml`), both at 100 columns:

```bash
make lint                              # Ruff check + Prettier checks
cd frontend && npm run format          # apply Prettier (same in mobile/)
backend/.venv/bin/python -m ruff format .   # apply Ruff, from the repo root
```

Ruff rules E711/E712 and UP042 are off on purpose (SQLAlchemy comparisons and
`str, Enum` behaviour on safety paths); the reasons are in `ruff.toml`.

## Deployment

Production is decommissioned. [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) is the complete
guide to standing it up again: Railway (API, PostgreSQL + pgvector, optional OpenMRS),
Vercel (web) and Expo EAS (Android), with every variable. The three gotchas that cost the
most time:

- **Vercel attributes deploys to the commit author** and silently skips the build when that
  GitHub account has no seat on the team (`TEAM_ACCESS_REQUIRED`, no build log).
- **SQLAlchemy is pinned to `>=2.0.36,<2.1`.** An unpinned rebuild pulled 2.1.1 and
  crash-looped production at `alembic upgrade head`.
- **EAS updates need `--clear-cache` and an explicit `EXPO_PUBLIC_API_URL`**, or a cached
  Metro transform can ship a bundle without the API URL.

## Clinical evaluation

Clinicians **verify** team-drafted material; they don't author it. The team drafts
each scenario and proposed response from Alzheimer's Association guidance, a second
team member checks it against the source, and a clinician approves, approves with
edits, or rejects. See
[CLINICIAN_VERIFICATION_WORKFLOW.md](docs/clinical-evaluation/CLINICIAN_VERIFICATION_WORKFLOW.md)
and [EVALUATION_FRAMEWORK.md](docs/clinical-evaluation/EVALUATION_FRAMEWORK.md).

All commands run from `backend/` with the provider's API key set. Live runs share the
OpenAI organisation's rate limit with production, so keep them throttled. The scores
are an automated screen, not a clinical verdict.

```bash
# Render a clinician packet from a batch file
python -m scripts.render_verification_packet ../docs/clinical-evaluation/batches/batch_01.json

# Live Moment Coach validation: replies, scores and a blind clinician sample
python -m tests.evaluation.run_coach_validation --samples 3 --calls-per-minute 15 --out ../docs/clinical-evaluation/runs

# OpenMRS A/B: does a linked record change the escalation advice?
python -m tests.evaluation.run_openmrs_ab --samples 10
```

Results so far: [VALIDATION_RESULTS_2026-09-30.md](docs/clinical-evaluation/VALIDATION_RESULTS_2026-09-30.md)
and [OPENMRS_RECOMMENDATION.md](docs/clinical-evaluation/OPENMRS_RECOMMENDATION.md).

## Project status and handoff

### Delivered

- Moment Coach on web and Android with RAG grounding, behavioural memory, read-aloud and voice input, in three languages
- Safety Gate v2 with a full-screen emergency alert on web and mobile; 129-case regression corpus and red-team harness
- Response guard with repair pass, applied on both platforms
- OpenMRS health-record link (web and mobile) with a warm cache, recent-condition surfacing and the "call the doctor today" escalation rule
- Facility (B2B) portal on web and mobile
- Clinician verification workflow, evaluation framework, batch 01 packet, four live validation runs (384 replies) and the OpenMRS A/B (10/10 with the record vs. 0/10 without)
- Final report (30 Sep) and final demo (21 Oct): see [docs/README.md](docs/README.md#final-deliverables-october-2026)

### Not validated / provisional

- **No clinician has signed off yet.** Batch 01 and the blind sample are ready but unscored.
- `TODO(LOF-APPROVAL)` items in code: the 37.8 °C fever threshold and the signals behind the
  "call the doctor today" rule (`clinical_context.py`), and `MEDICATION_RISK` routing, which
  still generates a coached reply.
- Spanish and Hindi safety copy awaits professional native review.
- OpenMRS is **GO for demos on synthetic patients, NO-GO for real records** until there is
  patient-scoped authorisation (SMART on FHIR), privacy sign-off with a zero-retention
  agreement from the model provider, a shared cache, and clinician review of record-driven replies.
- Rate limiting, availability and timing metrics are per process, not shared across instances.
- Production is shut down: the Android APKs in testers' hands no longer work, and the OpenAI
  key production used should be revoked (see the decommission record in
  [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md#decommission-record-2026-10-22)).

### Recommended next steps

In order: (1) clinician scoring of batch 01 and the blind sample; (2) answer-first and
"who to call" prompt fixes (the two weakest validation results); (3) mobile parity —
streaming read-aloud and caregiver inactivity sign-out; (4) device end-to-end tests for
mobile, starting with the emergency path; (5) the conditions above before any real health
record. The full ordered list is in
[docs/WEB_MOBILE_DIFFERENCES.md](docs/WEB_MOBILE_DIFFERENCES.md#5-future-work-list-ordered);
deliberately deferred features are in [docs/DEFERRED.md](docs/DEFERRED.md).

## Documentation

[docs/README.md](docs/README.md) indexes every document. The most useful ones:

- [ARCHITECTURE.md](ARCHITECTURE.md) — system design and data flows
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — production topology, redeploy steps, decommission record
- [docs/learning-patterns.md](docs/learning-patterns.md) — retrospective: what the build taught us
- [docs/SAFETY_ARCHITECTURE.md](docs/SAFETY_ARCHITECTURE.md) — safety gate design, known gaps, open clinical questions
- [docs/WEEKLY_REPORT_2026-09-30.md](docs/WEEKLY_REPORT_2026-09-30.md) — final sprint report
- [docs/WEB_MOBILE_DIFFERENCES.md](docs/WEB_MOBILE_DIFFERENCES.md) — platform gaps and future work
- [mobile/README.md](mobile/README.md) and [rag/README.md](rag/README.md) — per-package guides

## License

Licensed under the [Apache License 2.0](LICENSE). See [NOTICE](NOTICE) for copyright
attribution.
