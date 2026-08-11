from pydantic import BaseModel, ConfigDict


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    name_ru: str | None = None
    icon: str | None = None


class CategoryCreate(BaseModel):
    name: str
    name_ru: str | None = None
    icon: str | None = None
