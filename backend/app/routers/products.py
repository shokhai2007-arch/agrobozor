import math

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, update as sa_update
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models.models import Product, User, Category, Unit, Currency, HarvestStatus
from app.schemas.product import ProductCreate, ProductUpdate, ProductOut, ProductListItem, PaginatedProducts
from app.services.deps import get_current_user
from app.services.storage import save_image

router = APIRouter(prefix="/api/products", tags=["products"])


@router.get("", response_model=PaginatedProducts)
async def list_products(
    db: AsyncSession = Depends(get_db),
    category_id: int | None = Query(default=None),
    region: str | None = Query(default=None),
    district: str | None = Query(default=None),
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    min_volume: float | None = Query(default=None, ge=0),
    max_volume: float | None = Query(default=None, ge=0),
    status_harvest: HarvestStatus | None = Query(default=None),
    search: str | None = Query(default=None, description="Sarlavha bo'yicha qidiruv"),
    sort_by: str = Query(default="created_at", pattern="^(created_at|price|volume)$"),
    sort_order: str = Query(default="desc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    """E'lonlar tasmasi — filtrlash, qidiruv va paginatsiya bilan."""
    query = select(Product).where(Product.is_active == True).options(selectinload(Product.category))
    count_query = select(func.count()).select_from(Product).where(Product.is_active == True)

    filters = []
    if category_id is not None:
        filters.append(Product.category_id == category_id)
    if region:
        filters.append(Product.region == region)
    if district:
        filters.append(Product.district == district)
    if min_price is not None:
        filters.append(Product.price >= min_price)
    if max_price is not None:
        filters.append(Product.price <= max_price)
    if min_volume is not None:
        filters.append(Product.volume >= min_volume)
    if max_volume is not None:
        filters.append(Product.volume <= max_volume)
    if status_harvest is not None:
        filters.append(Product.status_harvest == status_harvest)
    if search:
        filters.append(Product.title.ilike(f"%{search}%"))

    for f in filters:
        query = query.where(f)
        count_query = count_query.where(f)

    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    sort_column = getattr(Product, sort_by)
    query = query.order_by(sort_column.desc() if sort_order == "desc" else sort_column.asc())
    query = query.offset((page - 1) * page_size).limit(page_size)

    result = await db.execute(query)
    products = result.scalars().all()

    total_pages = math.ceil(total / page_size) if total > 0 else 1

    return PaginatedProducts(
        items=products,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/my", response_model=list[ProductOut])
async def my_products(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Joriy foydalanuvchining o'z e'lonlari (nofaollarni ham o'z ichiga oladi)."""
    query = (
        select(Product)
        .where(Product.user_id == current_user.id)
        .options(selectinload(Product.category), selectinload(Product.owner))
        .order_by(Product.created_at.desc())
    )
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{product_id}", response_model=ProductOut)
async def get_product(product_id: int, db: AsyncSession = Depends(get_db)):
    """E'lon tafsilotlari. Ko'rishlar sonini +1 oshiradi."""
    query = (
        select(Product)
        .where(Product.id == product_id)
        .options(selectinload(Product.category), selectinload(Product.owner))
    )
    result = await db.execute(query)
    product = result.scalar_one_or_none()

    if not product:
        raise HTTPException(404, "E'lon topilmadi")

    await db.execute(
        sa_update(Product).where(Product.id == product_id).values(views_count=Product.views_count + 1)
    )
    await db.commit()

    return product


@router.post("", response_model=ProductOut, status_code=201)
async def create_product(
    data: ProductCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Yangi e'lon qo'shish."""
    category = await db.get(Category, data.category_id)
    if not category:
        raise HTTPException(400, "Kategoriya topilmadi")

    product = Product(**data.model_dump(), user_id=current_user.id)
    db.add(product)
    await db.commit()

    query = (
        select(Product)
        .where(Product.id == product.id)
        .options(selectinload(Product.category), selectinload(Product.owner))
    )
    result = await db.execute(query)
    return result.scalar_one()


@router.patch("/{product_id}", response_model=ProductOut)
async def update_product(
    product_id: int,
    data: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """O'z e'lonini tahrirlash."""
    product = await db.get(Product, product_id)
    if not product:
        raise HTTPException(404, "E'lon topilmadi")
    if product.user_id != current_user.id:
        raise HTTPException(403, "Bu e'lon sizga tegishli emas")

    update_data = data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(product, key, value)

    await db.commit()

    query = (
        select(Product)
        .where(Product.id == product_id)
        .options(selectinload(Product.category), selectinload(Product.owner))
    )
    result = await db.execute(query)
    return result.scalar_one()


@router.delete("/{product_id}", status_code=204)
async def delete_product(
    product_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """O'z e'lonini o'chirish."""
    product = await db.get(Product, product_id)
    if not product:
        raise HTTPException(404, "E'lon topilmadi")
    if product.user_id != current_user.id:
        raise HTTPException(403, "Bu e'lon sizga tegishli emas")

    await db.delete(product)
    await db.commit()


@router.post("/upload-image")
async def upload_product_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """Bitta rasmni yuklaydi, public URL qaytaradi. Frontend har rasm uchun alohida chaqiradi."""
    url = await save_image(file, subfolder="products")
    return {"url": url}
