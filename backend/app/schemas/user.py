from pydantic import BaseModel, ConfigDict
from datetime import datetime
from app.models.models import UserRole


class UserBase(BaseModel):
    full_name: str
    phone_number: str | None = None


class UserCreate(UserBase):
    telegram_id: int
    username: str | None = None
    role: UserRole = UserRole.xaridor


class UserUpdate(BaseModel):
    full_name: str | None = None
    phone_number: str | None = None
    role: UserRole | None = None
    contact_data: str | None = None


class UserOut(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    telegram_id: int
    username: str | None
    role: UserRole
    created_at: datetime
