from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # Bot
    BOT_TOKEN: str = "PUT_YOUR_BOT_TOKEN_HERE"

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://agrobozor:agrobozor@localhost:5432/agrobozor"

    # Web App
    WEBAPP_URL: str = "https://your-domain.com"

    # File storage
    UPLOAD_DIR: str = "static/uploads"
    MAX_UPLOAD_SIZE_MB: int = 5
    MAX_IMAGES_PER_PRODUCT: int = 5

    # CORS
    ALLOWED_ORIGINS: str = "https://your-domain.com,http://localhost:5173"

    # Supabase Storage (rasmlar uchun)
    SUPABASE_URL: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    STORAGE_BUCKET: str = "image"

    # Botni shu process ichida polling rejimida ishga tushirish (Render uchun; lokal docker-compose'da=false)
    RUN_BOT: bool = False

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
