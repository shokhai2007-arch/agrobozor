import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.routers import products, categories, users, stats

_bot_task: asyncio.Task | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Dev uchun: jadvallarni avtomatik yaratish. Prod'da Alembic ishlatish tavsiya etiladi.
    await init_db()

    # Render'da bot polling shu process ichida ishlaydi (RUN_BOT=true).
    # Lokal docker-compose'da bot alohida servis — bu yerda ishga tushmaydi.
    global _bot_task
    if settings.RUN_BOT:
        from bot import run_bot
        _bot_task = asyncio.create_task(run_bot())

    yield

    if _bot_task is not None:
        _bot_task.cancel()
        try:
            await _bot_task
        except asyncio.CancelledError:
            pass
        _bot_task = None


app = FastAPI(title="AgroBozor API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router)
app.include_router(categories.router)
app.include_router(products.router)
app.include_router(stats.router)


@app.get("/api/health")
async def health_check():
    return {"status": "ok"}