from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.models import User
from app.schemas.user import UserOut, UserUpdate
from app.services.deps import get_current_user
from app.services.telegram_auth import InitDataValidationError, validate_contact_data

router = APIRouter(prefix="/api/users", tags=["users"])


@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    """Joriy foydalanuvchi profili. Auth muvaffaqiyatli bo'lsa, foydalanuvchi avtomatik yaratiladi."""
    return current_user


@router.patch("/me", response_model=UserOut)
async def update_me(
    data: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Profilni yangilash (masalan, telefon raqamini tasdiqlash)."""
    update_data = data.model_dump(exclude_unset=True)
    contact_data = update_data.pop("contact_data", None)
    if contact_data:
        # Telegram native kontakt ulashishdan kelgan imzolangan ma'lumotni tekshiramiz
        try:
            contact = validate_contact_data(contact_data)
        except InitDataValidationError as exc:
            raise HTTPException(status_code=400, detail=str(exc))
        if str(contact.get("user_id")) != str(current_user.telegram_id):
            raise HTTPException(status_code=400, detail="contact_data boshqa foydalanuvchiga tegishli")
        if contact.get("phone_number") != update_data.get("phone_number"):
            raise HTTPException(status_code=400, detail="phone_number contact_data bilan mos emas")
    for key, value in update_data.items():
        setattr(current_user, key, value)
    await db.commit()
    await db.refresh(current_user)
    return current_user
