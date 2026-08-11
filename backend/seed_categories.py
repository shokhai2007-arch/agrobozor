"""
Boshlang'ich kategoriyalarni bazaga qo'shish uchun bir martalik skript.
Ishga tushirish: python seed_categories.py
"""
import asyncio
from sqlalchemy import select

from app.database import AsyncSessionLocal, init_db
from app.models.models import Category

CATEGORIES = [
    {"name": "Meva", "name_ru": "Фрукты", "icon": "🍎"},
    {"name": "Sabzavot", "name_ru": "Овощи", "icon": "🥕"},
    {"name": "Poliz", "name_ru": "Бахчевые", "icon": "🍉"},
    {"name": "Don", "name_ru": "Зерно", "icon": "🌾"},
    {"name": "Ko'katlar", "name_ru": "Зелень", "icon": "🌿"},
    {"name": "Quruq meva", "name_ru": "Сухофрукты", "icon": "🥜"},
    {"name": "Sut mahsulotlari", "name_ru": "Молочные продукты", "icon": "🥛"},
    {"name": "Boshqa", "name_ru": "Другое", "icon": "📦"},
]


async def seed():
    await init_db()
    async with AsyncSessionLocal() as db:
        for cat_data in CATEGORIES:
            result = await db.execute(select(Category).where(Category.name == cat_data["name"]))
            if result.scalar_one_or_none() is None:
                db.add(Category(**cat_data))
        await db.commit()
    print(f"✅ {len(CATEGORIES)} ta kategoriya tekshirildi/qo'shildi.")


if __name__ == "__main__":
    asyncio.run(seed())
