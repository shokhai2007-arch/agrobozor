"""
Telegram WebApp initData validatsiyasi.

Telegram Mini App frontend'dan har bir so'rovda `Telegram.WebApp.initData` qatorini
`Authorization: tma <initData>` header orqali yuboradi. Backend uni shu yerda
tekshiradi (HMAC-SHA256), soxta so'rovlarning oldini oladi.

Rasmiy hujjat: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
"""
import hashlib
import hmac
import json
import time
from urllib.parse import parse_qsl

from app.config import settings


class InitDataValidationError(Exception):
    pass


def _check_signature(parsed: dict) -> None:
    """Data-check-string hisoblab, hash'ni BOT_TOKEN bilan tekshiradi (HMAC-SHA256)."""
    received_hash = parsed.pop("hash", None)
    if not received_hash:
        raise InitDataValidationError("hash mavjud emas")

    data_check_arr = [f"{k}={v}" for k, v in sorted(parsed.items())]
    data_check_string = "\n".join(data_check_arr)

    secret_key = hmac.new(b"WebAppData", settings.BOT_TOKEN.encode(), hashlib.sha256).digest()
    calculated_hash = hmac.new(secret_key, data_check_string.encode(), hashlib.sha256).hexdigest()

    if not hmac.compare_digest(calculated_hash, received_hash):
        raise InitDataValidationError("hash mos kelmadi — soxta so'rov bo'lishi mumkin")


def _check_age(parsed: dict, max_age_seconds: int) -> None:
    auth_date = int(parsed.get("auth_date", 0))
    if time.time() - auth_date > max_age_seconds:
        raise InitDataValidationError("imzolangan ma'lumot muddati o'tgan")


def validate_init_data(init_data: str, max_age_seconds: int = 86400) -> dict:
    """
    Telegram WebApp initData'ni tekshiradi va foydalanuvchi ma'lumotini qaytaradi.

    Args:
        init_data: Telegram.WebApp.initData qatori (query-string formatida)
        max_age_seconds: auth_date qancha eski bo'lishi mumkinligi (default 24 soat)

    Returns:
        dict: {"id": ..., "first_name": ..., "last_name": ..., "username": ..., ...}

    Raises:
        InitDataValidationError: agar hash noto'g'ri yoki muddati o'tgan bo'lsa
    """
    if not init_data:
        raise InitDataValidationError("initData bo'sh")

    parsed = dict(parse_qsl(init_data, strict_parsing=True))
    _check_signature(parsed)
    _check_age(parsed, max_age_seconds)

    user_json = parsed.get("user")
    if not user_json:
        raise InitDataValidationError("user ma'lumoti mavjud emas")

    user_data = json.loads(user_json)
    return user_data


def validate_contact_data(contact_data: str, max_age_seconds: int = 86400) -> dict:
    """requestContact natijasidagi imzolangan kontakt ma'lumotini tekshiradi.

    Telegram native kontakt ulashishda raqam `getRequestedContact` orqali
    query-string ko'rinishida qaytadi (initData kabi HMAC-SHA256 imzo bilan):
    `contact={json}&auth_date=...&hash=...`

    Returns:
        dict: {"user_id": ..., "phone_number": ..., "first_name": ..., ...}

    Raises:
        InitDataValidationError: agar hash noto'g'ri yoki muddati o'tgan bo'lsa
    """
    if not contact_data:
        raise InitDataValidationError("contact_data bo'sh")

    parsed = dict(parse_qsl(contact_data, strict_parsing=True))
    _check_signature(parsed)
    _check_age(parsed, max_age_seconds)

    contact_json = parsed.get("contact")
    if not contact_json:
        raise InitDataValidationError("contact ma'lumoti mavjud emas")

    return json.loads(contact_json)
