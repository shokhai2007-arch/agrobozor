# AgroBozor — Production Deploy Qo'llanmasi

Ushbu hujjat: yangi versiyani GitHub'ga push qilganda barcha servislar qanday avtomatik
deploy bo'lishini, uni qanday nazorat qilishni va muammolarni qanday hal qilishni
tasvirlaydi. Kommentariyalar va UI kabi — izohlar o'zbek tilida.

> **Xavfsizlik**: repozitoriy **public**. Kalit/token **qiymatlari** bu hujjatga
> yozilmaydi — faqat qayerda saqlanishi ko'rsatiladi. Haqiqiy qiymatlar gitignored
> `backend/.env` va root `.env` fayllarida hamda platforma dashboard'larida turadi.

---

## 1. Arxitektura

```
                       push (main)
                            │
        ┌───────────────────┴───────────────────┐
        │ GitHub webhook                        │ GitHub webhook
        ▼                                       ▼
  ┌─────────────┐                        ┌──────────────┐
  │ Render      │  Docker build          │ Vercel       │  npm run build
  │ (web)       │  backend/Dockerfile    │ (static)     │  VITE_API_BASE_URL
  │             │  health: /api/health   │              │  inline qilinadi
  │ backend+bot │                        │ frontend     │
  │ (RUN_BOT)   │                        │ (index.html) │
  └──────┬──────┘                        └──────┬───────┘
         │                                     │
         │ HTTPS /api/*                        │ absolute URL
         ▼                                     ▼
  ┌───────────────────────────────────────────────┐
  │ Supabase (PostgreSQL + Storage bucket `image`)│
  └───────────────────────────────────────────────┘
```

- **Bot** alohida servis emas — backend jarayonida ishlaydi (`RUN_BOT=true`), backend
  bilan birga deploy bo'ladi.
- **Frontend ↔ backend** absolute URL orqali (build paytida `VITE_API_BASE_URL`
  JavaScript bundle'iga yoziladi).
- **Rasmlar** local diskda emas, Supabase Storage'da saqlanadi (public URL) — servis
  restart'idan omon qoladi.

## 2. Platforma xizmatlari

| Komponent | Platforma | URL / ID | Deploy usuli |
|---|---|---|---|
| Backend + bot | Render web service `your-backend` (`srv-xxxxxxxxxxxx`) | `https://your-backend.onrender.com` | auto-deploy, commit trigger, Docker `backend/` |
| Frontend | Vercel project `your-frontend` (`prj_xxxxxxxxxxxxxxxx`) | `https://your-frontend.vercel.app` (asosiy; boshqa deploy'lar uchun Vercel avtomatik `*-hash.vercel.app` URL'lar yaratadi) | git integratsiya (GitHub ulangan) |
| Baza | Supabase `your-supabase-ref` | `https://your-supabase-ref.supabase.co` | `init_db()` startda jadval yaratadi |
| Storage | Supabase Storage bucket `image` (public, 5MB, image/*) | — | `app/services/storage.py` |
| Source | GitHub `your-github-username/agrobozor` (public, `main`) | — | push |

## 3. Deploy oqimi (push → production)

Har bir `git push origin main` da ikkala platforma **o'z webhook'i** orqali bir marta
pull qiladi va parallel deploy qiladi (bog'liqlik yo'q):

1. **Render**: commit → Docker build (`backend/Dockerfile`) → konteyner start →
   `/api/health` 200 bo'lganda `live`. Bot ham ishga tushadi.
2. **Vercel**: commit → `npm run build` (`VITE_API_BASE_URL` inline) → CDN'da `READY`.
3. **GitHub Actions `deploy-check`** (shu repo'da): ikkala deploy'ni kuzatadi va natijaga
   qarab commit'ga yashil ✓ / qizil ✗ belgisini qo'yadi. Faqat **kuzatadi** — deploy
   qilmaydi, ya'ni ikki marta pull bo'lmaydi.

Qo'lda tekshirish (ixtiyoriy):

```bash
gh workflow run deploy-check.yml        # qo'lda qayta ishga tushirish
curl -s https://your-backend.onrender.com/api/health
curl -s https://your-backend.onrender.com/api/categories | head -c 300
```

## 4. Env o'zgaruvchilari (kalit nomlari — qiymatlari nima kerak bo'lsa)

| Kalit | Qayerda saqlanadi | Izoh |
|---|---|---|
| `BOT_TOKEN` | `backend/.env` (local), Render dashboard, root `.env` (compose) | Telegram bot tokeni |
| `DATABASE_URL` | `backend/.env`, Render dashboard | `postgresql+asyncpg://...pooler.supabase.com:5432/postgres?ssl=require` |
| `SUPABASE_URL` | `backend/.env`, Render dashboard | Supabase proyekt URL |
| `SUPABASE_SERVICE_ROLE_KEY` | `backend/.env`, Render dashboard | Storage uchun service-role |
| `STORAGE_BUCKET` | `backend/.env`, Render dashboard | `image` |
| `WEBAPP_URL` | `backend/.env`, Render dashboard | Frontend URL (bot uchun) — asosiy: `https://your-frontend.vercel.app` |
| `ALLOWED_ORIGINS` | `backend/.env`, Render dashboard | Frontend URL(lar), `localhost:5173` — **slashsiz** (trayling slash CORS 400 beradi) |
| `RUN_BOT` | Render dashboard | `true` |
| `VITE_API_BASE_URL` | **Vercel** (Environment Variables, target: Production) | Backend URL — **oxirida `/` bo'lmasin** |
| `RENDER_API_KEY` | **GitHub Secrets → Actions** | Workflow uchun |
| `RENDER_SERVICE_ID` | **GitHub Secrets → Actions** | Workflow uchun — Render Service ID (`srv-...`, Dashboard → Service → Settings) |
| `VERCEL_TOKEN` | **GitHub Secrets → Actions** | Workflow uchun |
| `VERCEL_PROJECT_ID` | **GitHub Secrets → Actions** | Workflow uchun — Vercel Project ID (`prj_...`, Project → Settings → General) |
| `BACKEND_URL` | **GitHub Secrets → Actions** | Workflow uchun (backend URL) |
| `FRONTEND_URL` | **GitHub Secrets → Actions** | Workflow uchun (frontend URL) |

Eslatmalar:

- `VITE_API_BASE_URL` oxirida `/` qo'yilsa `//api/...` qo'shaloq slash paydo bo'ladi → 404.
  `frontend/src/api/client.js` endi buni avtomatik tozalaydi, ammo toza qiymat ishlatish yaxshiroq.
- Vercel'da `VITE_API_BASE_URL` faqat **Production** target'ga qo'yilgan — Preview
  deploy'larda u bo'lmaydi va API relative (404) bo'ladi. Preview kerak bo'lsa target'ga
  "Preview" ni ham qo'shing.

## 5. GitHub Actions — Deploy Check

Fayl: `.github/workflows/deploy-check.yml`

- **Trigger**: `push` (main) + `workflow_dispatch` (qo'lda).
- **Job `render`**: push qilingan commit SHA bo'yicha Render deploy'ni topadi →
  terminal holatgacha kutadi (`live` ✓ / `build_failed|canceled` ✗) → `/api/health`
  tekshiradi.
- **Job `vercel`**: `meta.githubCommitSha` bo'yicha production deploy'ni topadi →
  `READY` ✓ / `ERROR` ✗ → end-to-end tekshiradi (bundle'da slash yo'qligi,
  `/api/categories` va `/api/products` 200).
- Har 15 soniyada polling, 20 daqiqa timeout. Jamoatchilik fayli **deploy trigger
  qilmaydi** — faqat o'qiydi.

Natija commit belgisida ko'rinadi. Qizil bo'lsa, qaysi job (qaysi platforma) fail
bo'lganini oching va quyidagi "Muammolar" bo'limiga qarang.

## 6. Yangi versiya chiqarish (checklist)

1. **Localda tekshirish**: `cd frontend && npm run build`; backend import'lar toza.
2. **Baza o'zgarganmi?** Alembic yo'q — `init_db()` faqat **yangi** jadval yaratadi,
   mavjud jadvalga ALTER qilmaydi. Kolonna qo'shilsa/o'zgarsa:
   Supabase → SQL Editor → qo'lda `ALTER TABLE ...` yozing.
3. **Kategoriyalar o'zgarganmi?** `seed_categories.py` idempotent — Render
   dashboard → Service → Shell → `python seed_categories.py` ishga tushiring
   (yoki localda `DATABASE_URL` bilan).
4. **`git add -A && git commit -m "..." && git push origin main`**.
5. GitHub'da Actions run'ni oching — ikkala job yashil bo'lguncha kutib turing.
6. Frontend'ni brauzerda oching: kategoriyalar, e'lonlar, rasm upload (Telegram ichida).

## 7. Muammolar (troubleshooting)

| Alomat | Sabab | Yechim |
|---|---|---|
| Actions'da `render` job fail — "deploy topilmadi" | Push Render'ga bormagan | Render dashboard → service → Settings → Auto Deploy `Yes` + branch `main` |
| Actions'da `render` fail — `build_failed` | Docker build xatosi | Build loglarini oching (`dashboard.render.com/web/srv-xxxxxxxxxxxx`), odatda `requirements.txt` yoki `.env` yetishmasligi |
| Actions'da `vercel` fail — "deploy topilmadi" | Vercel git ulanishi uzilgan | Vercel → Project → Settings → Git → Connected Git Repository |
| Vercel deploy `ERROR` | Build xatosi (`npm run build`) | Vercel deployment build logs'ini oching |
| Frontend 404 `//api/...` | `VITE_API_BASE_URL` oxirida `/` | Env'ni tozalang, redeploy; `client.js` o'zi tozalaydi |
| Backend `400 Disallowed CORS origin` | `ALLOWED_ORIGINS` da trailing slash (`https://x.com/`) — brauzer Origin'ni slahsiz yuboradi, aniq moslash muvaffaqiyatsiz | Render env'dan slashni olib tashlang, redeploy |
| Backend `/api/*` 401 | `tma` initData yaroqsiz | BOT_TOKEN mosligini tekshiring; 24 soatlik amal qilish muddati |
| Bot log'ida `TelegramConflictError: terminated by other getUpdates request` | Redeploy paytida eski instance hali polling qilmoqda — Telegram bir token uchun bitta `getUpdates` ga ruxsat beradi | 20–40 soniya kutish kifoya — eski instance to'xtagach konflikt o'zi hal bo'ladi. Davomiy bo'lsa boshqa manba (ikkinchi servis/lokal jarayon) qidiring |
| Bot ishlamayapti | Backend log'larida "Start polling" yo'q | `RUN_BOT=true` Render'da yo'q / token noto'g'ri |
| Rasm yuklamayapti (502) | Supabase Storage sozlanmagan | Bucket `image` public va 5MB limit; service-role key to'g'ri |
| Baza ulana olmadi (backend start fail) | `DATABASE_URL` noto'g'ri | Pooler host/parolni tekshiring, `?ssl=require` shart |

## 8. Muhim qoidalar (eslatma)

- **Secret'lar komyutga tushmaydi**: `.gitignore`da `.env` bor; yangi kalit qo'shilsa
  `backend/.env.example`'ni yangilang (shu fayl commit qilinadi).
- **Supabase paroli o'zgarsa**: 3 joyda yangilang — `backend/.env`, Render dashboard,
  root `.env`.
- **Ngrok (local dev)**: faqat local sinov uchun; production qayta ishga tushganda
  `WEBAPP_URL`/`ALLOWED_ORIGINS`'ga tegmaslik.
