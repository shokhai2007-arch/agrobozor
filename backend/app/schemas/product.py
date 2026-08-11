from pydantic import BaseModel, ConfigDict, Field, field_validator
from datetime import datetime

from app.models.models import Unit, Currency, HarvestStatus
from app.schemas.category import CategoryOut
from app.schemas.user import UserOut


class ProductBase(BaseModel):
    title: str = Field(min_length=2, max_length=255)
    description: str | None = Field(default=None, max_length=2000)
    category_id: int
    volume: float = Field(gt=0)
    unit: Unit
    price: float = Field(default=0, ge=0)
    currency: Currency = Currency.UZS
    status_harvest: HarvestStatus
    region: str = Field(min_length=2, max_length=100)
    district: str = Field(min_length=2, max_length=100)
    location_lat: float | None = None
    location_lng: float | None = None


class ProductCreate(ProductBase):
    images: list[str] = Field(default_factory=list, max_length=5)


class ProductUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    category_id: int | None = None
    volume: float | None = Field(default=None, gt=0)
    unit: Unit | None = None
    price: float | None = Field(default=None, ge=0)
    currency: Currency | None = None
    status_harvest: HarvestStatus | None = None
    region: str | None = None
    district: str | None = None
    is_active: bool | None = None
    images: list[str] | None = None


class ProductOut(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    images: list[str]
    is_active: bool
    views_count: int
    created_at: datetime
    category: CategoryOut
    owner: UserOut


class ProductListItem(BaseModel):
    """Tasma (feed) uchun yengillashtirilgan chiqish — to'liq owner yubormaymiz."""
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    volume: float
    unit: Unit
    price: float
    currency: Currency
    status_harvest: HarvestStatus
    region: str
    district: str
    images: list[str]
    created_at: datetime
    category: CategoryOut


class PaginatedProducts(BaseModel):
    items: list[ProductListItem]
    total: int
    page: int
    page_size: int
    total_pages: int
