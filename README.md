# AgroBozor — Telegram Mini App

Dehqon, fermer va bog'bonlar o'z mahsulotlarini (meva, sabzavot, g'alla, chorva va h.k.) e'lon sifatida joylashtiradigan va xaridorlar bilan bog'lanadigan Telegram Mini App. Bot orqali ochiladi, to'liq Telegram ichida ishlaydi.

## Imkoniyatlar

- **E'lonlar**: mahsulot nomi, kategoriya, narx, miqdor, ta'rif va 5 tagacha rasm
- **Kategoriyalar**: oldindan yuklangan (idempotent seed skripti bilan)
- **Profil**: ism + telefon raqamini Telegram tasdiqlash orqali kiritish
- **Autentifikatsiya**: Telegram `initData` HMAC orqali tekshiriladi (`Authorization: tma <initData>`), 24 soat amal qiladi; foydalanuvchi birinchi so'rovda avtomatik yaratiladi
- **Rasmlar**: Supabase Storage'da (production), lokal rejimda diskda (`static/uploads/`)

## Arxitektura

```
┌─────────────────────────────┐
│  Telegram (bot + mini app)  │
└──────┬──────────────┬───────┘
       │ /start, Menu │  HTTPS Mini App
       │              ▼
┌──────────────┐   ┌──────────────────┐
│ backend      │   │ frontend         │
│ FastAPI      │◄──│ React + Vite     │
│ + Aiogram 3  │   │ + Tailwind       │
│ (bot ichida) │   │ (Vercel)         │
└──────┬───────┘   └──────────────────┘
       │
       ▼
┌──────────────────────────────┐
│ Supabase (PostgreSQL +       │
│ Storage bucket "image")      │
└──────────────────────────────┘
```

- **backend** — FastAPI + Aiogram 3, async SQLAlchemy + asyncpg. Jadvalar startda `init_db()` bilan avtomatik yaratiladi (Alembic ishlatilmaydi).
- **frontend** — React 18 + Vite 5 + Tailwind, oddiy JSX (TypeScript yo'q). UI matnlari o'zbek tilida.
- **bot** — faqat Mini App ochadi; `bot.py` har startda `delete_webhook()` chaqiradi (polling rejimi).
- Production'da bot **backend jarayoni ichida** ishlaydi (`RUN_BOT=true`); lokal docker-compose'da alohida konteyner.

## Loyiha struktura

```
agrobozor/
├── backend/                  # FastAPI + Aiogram 3
│   ├── app/
│   │   ├── main.py           # FastAPI ilova (CORS, static, routerlar)
│   │   ├── config.py         # Sozlamalar (.env orqali)
│   │   ├── database.py       # SQLAlchemy async engine + init_db()
│   │   ├── models/           # DB modellari (jadval yaratish manbai)
│   │   ├── schemas/          # Pydantic sxemalar
│   │   ├── routers/          # products, categories, users
│   │   └── services/         # telegram_auth, storage, deps
│   ├── bot.py                # Telegram bot (polling)
│   ├── seed_categories.py    # Kategoriyalarni yuklash (idempotent)
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/                 # React (Vite) + Tailwind
│   ├── src/
│   │   ├── pages/            # Feed, Detail, Create, Profile
│   │   ├── components/
│   │   ├── api/              # Backend bilan aloqa (client.js)
│   │   └── hooks/useTelegram.js
│   ├── Dockerfile
│   └── vite.config.js        # dev proxy → backend
├── .github/workflows/deploy-check.yml
├── docker-compose.yml        # Lokal stack (db+backend+bot+frontend+ngrok)
├── DEPLOY.md                 # Production deploy + ops qo'llanmasi
└── AGENTS.md                 # AI agentlar uchun qo'llanma
```

## API Endpointlar

| Method | Endpoint | Tavsif |
|---|---|---|
| GET | `/api/health` | Sog'liq tekshiruvi (auth talab qilmaydi) |
| GET | `/api/categories` | Kategoriyalar ro'yxati |
| GET | `/api/products` | E'lonlar (filter, paginatsiya) |
| GET | `/api/products/{id}` | E'lon tafsilotlari |
| GET | `/api/products/my` | O'z e'lonlarim |
| POST | `/api/products` | Yangi e'lon |
| PATCH | `/api/products/{id}` | E'lonni tahrirlash |
| DELETE | `/api/products/{id}` | E'lonni o'chirish |
| POST | `/api/products/upload-image` | Rasm yuklash (≤5MB, ≤5 ta) |
| GET | `/api/users/me` | Joriy foydalanuvchi |
| PATCH | `/api/users/me` | Profilni yangilash (telefon) |

Barcha `/api/*` (health'dan tashqari) so'rovlar `Authorization: tma <initData>` header talab qiladi — frontend buni avtomatik qo'shadi. To'liq hujjat: backend ishlayotganda `http://localhost:8000/docs`.

---

# Lokal ishga tushirish

Ikkala usul: **Docker** (tavsiya etiladi — Python/Node/PostgreSQL o'rnatish shart emas) va **native**.

## Docker bilan (tavsiya etiladi)

1. **Root `.env`** faylini yarating (asos sifatida `backend/.env.example` ni va quyidagi ro'yxatni oling):

```bash
cp backend/.env.example backend/.env   # backend uchun (native rejimda)
```

Root `.env` (docker-compose uchun) quyidagi kalitlarni talab qiladi:

| Kalit | Qiymat |
|---|---|
| `POSTGRES_USER` | baza foydalanuvchisi (masalan `agrobozor`) |
| `POSTGRES_PASSWORD` | baza paroli |
| `POSTGRES_DB` | baza nomi (masalan `agrobozor`) |
| `BOT_TOKEN` | @BotFather'dan olingan token |
| `WEBAPP_URL` | frontend HTTPS manzili (lokalda ngrok URL'i) |
| `ALLOWED_ORIGINS` | `http://localhost:5173` (vergul bilan ajratilgan) |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` / `STORAGE_BUCKET` | rasm saqlash (lokalda bo'sh qoldirsa ham ishlaydi — diskka tushadi) |
| `NGROK_AUTHTOKEN` | faqat ngrok servisi uchun (ixtiyoriy) |

2. Ishga tushirish:

```bash
docker compose up -d --build                        # db + backend + bot + frontend
docker compose exec backend python seed_categories.py   # bir martalik kategoriyalar
```

- API: `http://localhost:8000` (docs: `/docs`), frontend: `http://localhost:5173` (HMR bind-mount orqali ishlaydi)
- Bot soxta token bilan konteyner chiqib ketadi, qolganlari ishlayveradi — real token qo'ying va `docker compose up -d bot`
- `docker compose down` ma'lumotni saqlaydi; `down -v` baza (`pgdata`) va rasmlar (`uploads`) volume'larini o'chiradi
- Telegram orqali sinash uchun: `ngrok` servisi `frontend:5173` ni tunellaydi (UI: `localhost:4040`). Ngrok URL'i har qayta ishga tushishda o'zgaradi — `WEBAPP_URL` va `ALLOWED_ORIGINS` ga yangisini qo'ying, keyin BotFather Menu Button'ni yangilang.

## Native (Docker'siz)

**Backend** (buyruqlar `backend/` papkasidan):

```bash
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # .env ni to'ldiring
```

`.env` ichida `BOT_TOKEN` va `DATABASE_URL` albatta kerak (lokal PostgreSQL bo'lishi shart):

```sql
CREATE DATABASE agrobozor;
CREATE USER agrobozor WITH PASSWORD 'parol';
GRANT ALL PRIVILEGES ON DATABASE agrobozor TO agrobozor;
```

```bash
python seed_categories.py                       # bir martalik
uvicorn app.main:app --host 0.0.0.0 --port 8000  # API
python bot.py                                    # bot — alohida terminal (polling)
```

**Frontend**:

```bash
cd frontend
npm install
cp .env.example .env    # VITE_API_BASE_URL ni backend manziliga o'zgartiring
npm run dev             # port 5173 (vite proxy backendga yo'naltiradi)
```

Production build: `npm run build` → `dist/` papkasi.

## Telegram'da sinash

1. `@BotFather` → botingiz → **Bot Settings** → **Menu Button** → **Configure Menu Button** → frontend URL'ini kiriting.
2. **MUHIM:** Telegram Mini App faqat **HTTPS** orqali ishlaydi. `localhost` bilan faqat Telegram Desktop'ning test rejimida yoki ngrok kabi tunnel orqali sinash mumkin.

---

# Production deploy (noldan)

Quyidagi tartibda barcha servislarni sozlang. Joriy production: backend Render'da (Docker), frontend Vercel'da, baza + rasm saqlash Supabase'da, deploy nazorati GitHub Actions'da. Ushbu stack'ka hozirgi o'rnatilgan misollar bilan tanishish uchun `DEPLOY.md` ni ham o'qing.

## Bosqich 1 — Supabase (baza + rasm saqlash)

1. [supabase.com](https://supabase.com) → **New Project** yarating.
2. **Project Settings → Database → Connection string** → *Transaction* (pooler) ulanish satrini oling. Unga `?ssl=require` qo'shib qo'ying:
   ```
   postgresql+asyncpg://postgres.<ref>:<parol>@aws-0-<region>.pooler.supabase.com:5432/postgres?ssl=require
   ```
3. **Project Settings → API** → `Project URL` (`https://<ref>.supabase.co`) va `service_role` kalitini oling (maxfiy — faqat serverda).
4. **Storage → New Bucket**: nomi `image`, **Public** rejimda yarating (keyin bucket **Settings → Configuration**: maksimal fayl 5 MB, ruxsat etilgan `image/*`).

> Jadval yaratish kerak emas — backend startda `init_db()` bilan barcha jadvallarni avtomatik yaratadi.

## Bosqich 2 — Telegram bot

1. `@BotFather` → `/newbot` → token oling.
2. (Frontend deploy'idan so'ng) **Menu Button** → frontend URL'ini qo'ying.

## Bosqich 3 — Render (backend + bot)

1. [dashboard.render.com](https://dashboard.render.com) → **New → Web Service** → GitHub repo'ni ulang (yoki Blueprint: root = `backend/`).
2. Sozlamalar:
   - **Root directory**: `backend`
   - **Environment**: `Docker` (repo'da `backend/Dockerfile` bor)
   - **Health Check Path**: `/api/health`
   - **Instance Type**: Free (proizvodstvoda Starter/Standard tavsiya etiladi)
3. **Environment variables** — quyidagilarni to'ldiring:

| Kalit | Qiymat |
|---|---|
| `BOT_TOKEN` | Bosqich 2 dagi token |
| `DATABASE_URL` | Bosqich 1 dagi pooler satri (`?ssl=require` bilan) |
| `SUPABASE_URL` | `https://<ref>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role kaliti |
| `STORAGE_BUCKET` | `image` |
| `WEBAPP_URL` | frontend URL — `https://...vercel.app` (oxirida `/` bo'lmasin!) |
| `ALLOWED_ORIGINS` | frontend URL(lar) + `http://localhost:5173`, vergul bilan (**slashsiz!**) |
| `RUN_BOT` | `true` — bot backend ichida polling ishlaydi |

4. **Auto-Deploy**: `Yes`, branch `main` — har push'da avtomatik deploy.

## Bosqich 4 — Vercel (frontend)

1. [vercel.com](https://vercel.com) → **Add New → Project** → GitHub repo'ni import qiling.
2. Sozlamalar:
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. **Environment Variables** (target: Production):
   - `VITE_API_BASE_URL` → backend URL, masalan `https://your-backend.onrender.com` — **oxirida `/` bo'lmasin!**

Deploy tugagach Vercel URL'ini oling — masalan `https://your-frontend.vercel.app`.

## Bosqich 5 — GitHub Actions (deploy nazorati, ixtiyoriy)

`.github/workflows/deploy-check.yml` har push'dan keyin Render va Vercel deploy'larini kuzatadi va commit'ga ✓/✗ belgisini qo'yadi (deploy qilmaydi). Ishlashi uchun:

**Settings → Secrets and variables → Actions** ga qo'shing:

| Secret | Qayerdan olinadi |
|---|---|
| `RENDER_API_KEY` | Render → Account Settings → API Keys |
| `RENDER_SERVICE_ID` | Render → Dashboard → Service → Settings → **Service ID** (masalan `srv-...`) |
| `VERCEL_TOKEN` | vercel.com → Account Settings → Tokens |
| `VERCEL_PROJECT_ID` | Vercel → Project → Settings → General → **Project ID** (masalan `prj_...`) |
| `BACKEND_URL` | Render servis URL'i |
| `FRONTEND_URL` | Vercel URL'i |

Bu oltita secret'ning **hammasi majburiy** — `RENDER_SERVICE_ID` va `VERCEL_PROJECT_ID` qo'shilmagan bo'lsa, workflow Render/Vercel deploy'larini topa olmaydi va push'dan keyin ~20 daqiqa kutib, so'ng muvaffaqiyatsiz tugaydi.

## Bosqich 6 — Tekshirish

1. BotFather → Menu Button → `https://<sizning-frontend>.vercel.app`.
2. Bot'ni oching → Menu Button → Mini App yuklanadi.
3. `curl https://<backend>.onrender.com/api/health` → `{"status":"ok"}` (yoki shunga o'xshash).
4. Telegram ichida: kategoriyalar ko'rinadi, e'lon yaratish (rasm bilan) va profil (telefon tasdiqlash) ishlaydi.

---

# Env o'zgaruvchilari to'liq ro'yxati

> Repozitoriy **public** — real kalit/token qiymatlari hech qachon commit qilinmaydi. Quyida har bir kalit nima ekani va qiymatini qayerdan olish ko'rsatilgan.

## Backend (`backend/.env` → lokal, Render dashboard, root `.env` → compose)

| Kalit | Tavsif | Qayerdan |
|---|---|---|
| `BOT_TOKEN` | Telegram bot tokeni | @BotFather → `/mybots` → API Token |
| `DATABASE_URL` | PostgreSQL ulanish satri (asyncpg) | Supabase → Settings → Database → Transaction pooler; oxiriga `?ssl=require` |
| `SUPABASE_URL` | Supabase proyekt URL | Supabase → Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Storage uchun service_role kaliti (**maxfiy**) | Supabase → Settings → API → service_role |
| `STORAGE_BUCKET` | Rasm saqlanadigan bucket | Supabase → Storage → bucket nomi (`image`) |
| `WEBAPP_URL` | Frontend HTTPS manzili (bot havolalari uchun) | Vercel deploy URL'i — slashsiz |
| `ALLOWED_ORIGINS` | CORS ruxsat etilgan manbalar (vergul bilan) | Frontend URL(lar) + `http://localhost:5173` — **slashsiz** |
| `RUN_BOT` | `true` — bot backend ichida polling | Render'da `true`, lokal compose'da `false` |
| `UPLOAD_DIR` | Lokal rasm papkasi (ixtiyoriy) | `static/uploads` |
| `MAX_UPLOAD_SIZE_MB` | Maksimal rasm hajmi (ixtiyoriy) | `5` |
| `MAX_IMAGES_PER_PRODUCT` | E'longa maksimal rasm (ixtiyoriy) | `5` |

## Frontend (`frontend/.env` → lokal, Vercel → env)

| Kalit | Tavsif | Qayerdan |
|---|---|---|
| `VITE_API_BASE_URL` | Backend URL (build paytida bundle'ga yoziladi) | Render servis URL'i — slashsiz; bo'sh qolsa dev proxy ishlaydi |

## Docker compose (root `.env`)

| Kalit | Tavsif |
|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Lokal baza hisobi (o'zingiz tanlaysiz) |
| `BOT_TOKEN`, `WEBAPP_URL`, `ALLOWED_ORIGINS`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STORAGE_BUCKET` | Backend env'lari bilan bir xil |
| `NGROK_AUTHTOKEN` | ngrok dashboard'idan (faqat ngrok servisi uchun) |

---

# Troubleshooting

| Alomat | Sabab | Yechim |
|---|---|---|
| `400 Disallowed CORS origin` | `ALLOWED_ORIGINS` da trailing slash bor (`https://x.com/`) — brauzer Origin'ni slahsiz yuboradi | Env'dan slashni olib tashlang, redeploy |
| Frontend `//api/...` 404 | `VITE_API_BASE_URL` oxirida `/` | Slashsiz qiymat qo'ying, Vercel'da redeploy (client.js o'zi ham tozalaydi) |
| `TelegramConflictError: terminated by other getUpdates request` | Deploy/redeploy paytida eski instance hali polling qilmoqda | 20–40 soniya kutish kifoya — eski instance o'lgach konflikt yo'qoladi |
| Backend `/api/*` 401 | `tma` initData yaroqsiz / eskirgan | `BOT_TOKEN` mosligini tekshiring; initData 24 soat amal qiladi |
| Bot ishlamayapti | Log'larda "Start polling" yo'q | Render'da `RUN_BOT=true` borligini va token to'g'riligini tekshiring |
| Rasm yuklamayapti (502) | Supabase Storage sozlanmagan | Bucket `image` public, 5MB limit, service_role to'g'ri |
| Backend start fail — baza | `DATABASE_URL` noto'g'ri | Pooler host/parolni tekshiring, `?ssl=require` shart |
| Jadvalga kolonna qo'shildi, ishlamayapti | `init_db()` faqat yangi jadval yaratadi, ALTER qilmaydi | Supabase → SQL Editor → qo'lda `ALTER TABLE ...` |
| Categories bo'sh | Seed ishga tushmagan | `python seed_categories.py` (idempotent — qayta ishlatish mumkin) |

---

Batafsil production oqimi, yangi versiya chiqarish checklist va deploy muammolari uchun **`DEPLOY.md`** ni o'qing.
