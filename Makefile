# Local run shortcuts. Production deployment is documented in docs/DEPLOYMENT.md.
# Run `make help` for the list.

PY      := backend/.venv/bin/python
VENV    := backend/.venv

.DEFAULT_GOAL := help
.PHONY: help up down clean logs db setup backend frontend mobile rag invite test lint

help: ## List targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  make %-10s %s\n", $$1, $$2}'

# --- Option A: everything in Docker -----------------------------------------

up: backend/.env ## Start db + backend + web in Docker (web :3000, api :8000)
	docker compose up --build

down: ## Stop the Docker stack
	docker compose down

clean: ## Stop the Docker stack and delete the local database volume
	docker compose down -v

logs: ## Follow Docker stack logs
	docker compose logs -f

# --- Option B: run each piece by hand ---------------------------------------

db: ## Start only PostgreSQL + pgvector (localhost:5432)
	docker compose up -d db

setup: backend/.env frontend/.env.local mobile/.env ## Install backend + frontend dependencies
	test -d $(VENV) || python3 -m venv $(VENV)
	$(PY) -m pip install -r backend/requirements.txt -r rag/requirements.txt
	cd frontend && npm install

backend: ## Migrate and run the API with reload on :8000
	cd backend && .venv/bin/alembic upgrade head && \
		.venv/bin/uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

frontend: ## Run the web app with hot reload on :3000
	cd frontend && npm run dev

mobile: ## Start the Expo dev server
	cd mobile && npm install && npx expo start

rag: ## Build the knowledge base (needs the db and RAG_OPENAI_API_KEY)
	docker compose exec db psql -U calmguide -d calmguide -c "CREATE EXTENSION IF NOT EXISTS vector;"
	set -a && . backend/.env && set +a && $(PY) -m rag.pipeline

invite: ## Generate one local invite code
	cd backend && .venv/bin/python scripts/generate_invite_codes.py --count 1 --label local-dev

test: ## Run backend, frontend and mobile tests
	cd backend && .venv/bin/python -m pytest -q
	cd frontend && npx vitest run
	cd mobile && npx jest

lint: ## Ruff + Prettier checks
	$(PY) -m ruff check .
	cd frontend && npm run format:check
	cd mobile && npm run format:check

# Copy an env example into place the first time only; never overwrite.
backend/.env:
	cp backend/.env.example $@
	@echo "Created $@ — set OPENAI_API_KEY before starting."

frontend/.env.local:
	cp frontend/.env.local.example $@

mobile/.env:
	cp mobile/.env.example $@
