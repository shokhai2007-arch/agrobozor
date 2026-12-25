from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.models import Product, User
from app.models.stat import StatEvent
from app.services.deps import get_current_user

router = APIRouter(prefix="/api/stats", tags=["stats"])

ALLOWED_EVENTS = {"app_open", "product_view", "contact_click"}


class EventIn(BaseModel):
    event_type: str
    product_id: int | None = None


@router.post("/event", status_code=204)
async def track_event(
    body: EventIn,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
):
    if body.event_type not in ALLOWED_EVENTS:
        raise HTTPException(status_code=422, detail="Noma'lum hodisa turi")
    db.add(StatEvent(event_type=body.event_type, user_id=user.id, product_id=body.product_id))
    await db.commit()


@router.get("/summary")
async def summary(db: AsyncSession = Depends(get_db), _: User = Depends(get_current_user)):
    """Umumiy ko'rsatkichlar (shaxsiy ma'lumotsiz): e'lonlar, foydalanuvchilar, oxirgi 7 kun faolligi."""
    products = await db.scalar(select(func.count()).select_from(Product).where(Product.is_active == True)) or 0
    users = await db.scalar(select(func.count()).select_from(User)) or 0

    since = datetime.utcnow() - timedelta(days=7)
    day = func.date(StatEvent.created_at)
    rows = (
        await db.execute(
            select(day, StatEvent.event_type, func.count())
            .where(StatEvent.created_at >= since)
            .group_by(day, StatEvent.event_type)
            .order_by(day)
        )
    ).all()

    totals = {"app_open": 0, "product_view": 0, "contact_click": 0}
    daily: dict[str, int] = {}
    for d, etype, cnt in rows:
        totals[etype] = totals.get(etype, 0) + cnt
        if etype == "app_open":
            daily[str(d)] = cnt

    return {"products": products, "users": users, "week": totals, "daily_opens": daily}
