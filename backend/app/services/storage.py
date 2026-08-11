"""
Rasm saqlash xizmati — Supabase Storage (bucket: STORAGE_BUCKET).
Yuklangan fayllar mahalliy diskda emas, Supabase'da saqlanadi va
public URL orqali qaytariladi. Qolgan kod faqat save_image() va
delete_image() funksiyalarini chaqiradi.
"""
import uuid
from pathlib import Path

import httpx
from fastapi import UploadFile, HTTPException

from app.config import settings

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def _base_url() -> str:
    return settings.SUPABASE_URL.rstrip("/")


def _headers() -> dict:
    return {
        "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
        "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
    }


async def _upload_object(object_path: str, contents: bytes, content_type: str) -> None:
    """Faylni Supabase Storage'ga yuklaydi (upsert)."""
    url = f"{_base_url()}/storage/v1/object/{settings.STORAGE_BUCKET}/{object_path}?upsert=true"
    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.put(
            url,
            content=contents,
            headers={**_headers(), "Content-Type": content_type},
        )
    if resp.status_code not in (200, 201):
        raise HTTPException(502, f"Rasmni yuklashda xato (Supabase {resp.status_code})")


async def save_image(file: UploadFile, subfolder: str = "products") -> str:
    """
    Yuklangan faylni Supabase'ga saqlaydi va public URL qaytaradi
    (masalan: https://<proyekt>.supabase.co/storage/v1/object/public/image/products/xxx.jpg)
    """
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, f"Ruxsat etilmagan fayl turi: {ext}. Ruxsat etilgan: {ALLOWED_EXTENSIONS}")

    contents = await file.read()
    size_mb = len(contents) / (1024 * 1024)
    if size_mb > settings.MAX_UPLOAD_SIZE_MB:
        raise HTTPException(400, f"Fayl juda katta ({size_mb:.1f}MB). Maksimal: {settings.MAX_UPLOAD_SIZE_MB}MB")

    filename = f"{uuid.uuid4().hex}{ext}"
    object_path = f"{subfolder}/{filename}"
    await _upload_object(object_path, contents, file.content_type or "application/octet-stream")

    return f"{_base_url()}/storage/v1/object/public/{settings.STORAGE_BUCKET}/{object_path}"


async def delete_image(image_url: str) -> None:
    """Public URL asosida Supabase'dan obyektni o'chiradi (xatolikni jim yutadi)."""
    prefix = f"{_base_url()}/storage/v1/object/public/{settings.STORAGE_BUCKET}/"
    if not image_url.startswith(prefix):
        return
    object_path = image_url[len(prefix):]
    url = f"{_base_url()}/storage/v1/object/{settings.STORAGE_BUCKET}/{object_path}"
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            await client.delete(url, headers=_headers())
    except Exception:
        pass