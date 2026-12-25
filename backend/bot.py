"""
AgroBozor Telegram bot. Faqat foydalanuvchini Mini App'ga yo'naltirish uchun.
Ishga tushirish: python bot.py
"""
import asyncio
import logging

from aiogram import Bot, Dispatcher, Router, F
from aiogram.filters import CommandStart
from aiogram.types import (
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    MenuButtonWebApp,
    Message,
    WebAppInfo,
)
from sqlalchemy import select

from app.config import settings
from app.database import AsyncSessionLocal
from app.models.models import User

logging.basicConfig(level=logging.INFO)
router = Router()


@router.message(CommandStart())
async def cmd_start(message: Message):
    await message.answer(
        "Assalomu alaykum! 👋\n\n"
        "<b>AgroBozor</b> — dehqon, fermer va bog'bonlarni xaridorlar bilan bog'laydigan platforma.\n\n"
        "Mahsulot sotmoqchimisiz yoki sotib olmoqchimisiz — Menu tugmasi orqali ilovani oching:",
        parse_mode="HTML",
        reply_markup=InlineKeyboardMarkup(
            inline_keyboard=[[
                InlineKeyboardButton(text="🌾 AgroBozor'ni ochish", web_app=WebAppInfo(url=settings.WEBAPP_URL))
            ]]
        ),
    )


@router.message(F.contact)
async def on_contact(message: Message):
    """Mini App'dagi requestContact natijasida telefon raqam service message sifatida keladi.

    Eski Telegram klientlarida javob Mini App'ga qaytmaydi — raqam faqat shu
    kanal orqali olinadi, DB'ga yozamiz.
    """
    contact = message.contact
    if not contact or not contact.phone_number:
        return
    async with AsyncSessionLocal() as session:
        user = await session.scalar(
            select(User).where(User.telegram_id == message.from_user.id)
        )
        if user:
            user.phone_number = contact.phone_number
            await session.commit()
    await message.answer("Telefon raqam saqlandi ✅")


async def run_bot():
    """Bot'ni ishga tushiradi: webhook o'chiriladi, polling boshlanadi.

    Lokal: python bot.py (main() orqali).
    Render: backend process'i ichida lifespan'dan asyncio task sifatida chaqiriladi (RUN_BOT=true).
    """
    bot = Bot(token=settings.BOT_TOKEN)
    dp = Dispatcher()
    dp.include_router(router)

    # Menu tugmasini Mini App'ga ulaymiz (BotFather'da qo'lda sozlash shart emas)
    try:
        await bot.set_chat_menu_button(
            menu_button=MenuButtonWebApp(text="AgroBozor", web_app=WebAppInfo(url=settings.WEBAPP_URL))
        )
    except Exception:
        logging.exception("Menu tugmasini o'rnatib bo'lmadi")

    await bot.delete_webhook(drop_pending_updates=True)
    await dp.start_polling(bot)


async def main():
    logging.basicConfig(level=logging.INFO)
    await run_bot()


if __name__ == "__main__":
    asyncio.run(main())
