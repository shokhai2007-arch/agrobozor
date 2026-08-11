from fastapi import Header, HTTPException, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.database import get_db
from app.models.models import User
from app.services.telegram_auth import validate_init_data, InitDataValidationError


async def get_current_user(
    authorization: str | None = Header(default=None),
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    'Authorization: tma <initData>' header'ini tekshiradi,
    foydalanuvchini bazadan topadi (yoki avtomatik yaratadi), qaytaradi.
    """
    if not authorization or not authorization.startswith("tma "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header 'tma <initData>' formatida bo'lishi kerak",
        )

    init_data = authorization[len("tma "):]

    try:
        tg_user = validate_init_data(init_data)
    except InitDataValidationError as e:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=str(e))

    telegram_id = tg_user["id"]

    result = await db.execute(select(User).where(User.telegram_id == telegram_id))
    user = result.scalar_one_or_none()

    if user is None:
        full_name = " ".join(filter(None, [tg_user.get("first_name"), tg_user.get("last_name")])) or "Foydalanuvchi"
        user = User(
            telegram_id=telegram_id,
            full_name=full_name,
            username=tg_user.get("username"),
        )
        db.add(user)
        try:
            await db.commit()
        except IntegrityError:
            # Parallel so'rovlar bir paytda 'user yo'q' deb INSERT qilganda (race condition)
            # bittasi yutqazadi — rollback qilib, boshqa so'rov yaratgan qatorni olamiz.
            await db.rollback()
            result = await db.execute(select(User).where(User.telegram_id == telegram_id))
            user = result.scalar_one_or_none()
            if user is None:
                raise
        await db.refresh(user)

    if user.is_blocked:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Foydalanuvchi bloklangan")

    return user
