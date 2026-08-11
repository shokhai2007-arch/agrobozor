# AGENTS.md

Telegram Mini App: farmers post/ buy agricultural product listings. Two independent apps, no shared tooling.

> Production deploy qo'llanmasi (push → auto-deploy → nazorat): **`DEPLOY.md`**.

## Run commands

Everything can run via Docker (recommended) or natively.

Native (all backend commands must run from `backend/` — `.` paths and `.env` are resolved relative to cwd):

```bash
cd backend
uvicorn app.main:app --host 0.0.0.0 --port 8000   # API
python bot.py                                     # bot — separate terminal, polling mode
python seed_categories.py                         # one-time seed; idempotent (checks by name)
cd ../frontend && npm run dev                     # port 5173, host:true
```

Docker (root `docker-compose.yml` + root `.env` — 4 services: db, backend, bot, frontend):

```bash
docker compose up -d --build                 # everything; bot no longer needs a separate terminal
docker compose exec backend python seed_categories.py   # one-time seed
docker compose down                          # keeps volumes; down -v wipes pgdata/uploads
```

- Frontend container bind-mounts `./frontend` — edit files on host, HMR applies (works without polling).
- Root `.env` ≠ `backend/.env`: compose variables (`POSTGRES_*`, `BOT_TOKEN`, `WEBAPP_URL`, `ALLOWED_ORIGINS`, `NGROK_AUTHTOKEN`) live in root `.env`; `backend/.env` is only for native runs. Container `BOT_TOKEN` comes from root `.env`; with a placeholder token the bot container exits (Unauthorized) while db/backend/frontend keep running.
- `frontend`/`backend` containers just `npm install`/`pip install` — they use `npm install` (no lockfile) and pinned requirements; rebuild needed after dependency changes.
- `ngrok` service (image `ngrok/ngrok`) tunnels `frontend:5173`; UI on `localhost:4040`. Free-tier URL (`*.ngrok-free.app`) changes on every ngrok restart — after restart: update `WEBAPP_URL` + `ALLOWED_ORIGINS` in root `.env`, `docker compose up -d backend bot`, and re-set BotFather Menu Button. Real browsers get an interstitial page at `*.ngrok-free.app` (one "Continue" click); curl needs `-H "ngrok-skip-browser-warning: 1"`.
- `vite.config.js` has `allowedHosts: true` (dev only) — required for the ngrok Host header, otherwise Vite returns 403 "Blocked request".

## Architecture

- `backend/` — FastAPI + Aiogram 3, async SQLAlchemy + asyncpg. `alembic` is installed but NOT configured: tables are auto-created by `init_db()` in the FastAPI lifespan (`app/database.py`). Schema changes = edit `app/models/models.py` only; no migration files exist.
- `frontend/` — React 18 + Vite 5 + Tailwind, plain JSX (no TypeScript). Comments/UI copy are in Uzbek — match that style.
- Bot only opens the Mini App; `bot.py` calls `delete_webhook()` on every start.

## Auth (critical)

Every `/api/*` route except `/api/health` requires header `Authorization: tma <initData>` (see `app/services/deps.py`). The backend HMAC-validates initData against `BOT_TOKEN` (`app/services/telegram_auth.py`, 24h expiry). Users are auto-created on first request. There is no way to test API endpoints from curl/browser without a real Telegram initData — generate one from a running Mini App session.

## Gotchas

- Backend needs `backend/.env` (from `.env.example`): `BOT_TOKEN` + `DATABASE_URL` (asyncpg). Without a real token, auth always fails; without PostgreSQL, startup fails. In Docker, the same vars come from root `.env` via compose `environment` (no `.env` file inside the image).
- Uploads go to local disk `static/uploads/` (relative to cwd); URLs returned as `/static/uploads/...` and served via the `/static` mount. Only `app/services/storage.py` needs replacing for S3 later.
- Telegram Mini Apps require HTTPS — local dev only via Telegram Desktop test mode or ngrok.
- No tests, no linter, no CI, no typecheck in the repo. Verification is manual: hit `http://localhost:8000/docs` / `npm run build`.

## API surface

`GET /api/products|categories|health`, `POST/PATCH/DELETE /api/products/{id}`, `POST /api/products/upload-image` (multipart, ≤5MB, ≤5 images), `GET/PATCH /api/users/me`. Full list in `README.md`.