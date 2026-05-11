from pydantic import BaseModel, Field
from typing import Optional, List
from uuid import UUID
from datetime import datetime

# Product schemas
class ProductBase(BaseModel):
    sku: Optional[str] = None
    name: str
    price: float = Field(default=0.0, ge=0)
    cost: float = Field(default=0.0, ge=0)
    category: str = ""
    stock: int = Field(default=0, ge=0)
    reorder: int = Field(default=0, ge=0)
    emoji: str = ""
    image: str = ""

class ProductCreate(ProductBase):
    pass

class ProductUpdate(ProductBase):
    name: Optional[str] = None
    price: Optional[float] = None
    cost: Optional[float] = None
    category: Optional[str] = None
    stock: Optional[int] = None
    reorder: Optional[int] = None
    emoji: Optional[str] = None
    image: Optional[str] = None

class Product(ProductBase):
    id: UUID
    updated_at: datetime
    synced: bool

    class Config:
        from_attributes = True

# Category schemas
class CategoryBase(BaseModel):
    name: str
    emoji: str = ""
    products: int = Field(default=0, ge=0)
    revenue: float = Field(default=0.0, ge=0)
    color: str = ""

class CategoryCreate(CategoryBase):
    pass

class CategoryUpdate(CategoryBase):
    name: Optional[str] = None
    emoji: Optional[str] = None
    products: Optional[int] = None
    revenue: Optional[float] = None
    color: Optional[str] = None

class Category(CategoryBase):
    id: UUID
    updated_at: datetime
    synced: bool

    class Config:
        from_attributes = True

# Order schemas
class OrderLineBase(BaseModel):
    id: UUID
    name: str
    price: float
    qty: int = Field(default=1, gt=0)
    emoji: str = ""

class OrderLineCreate(OrderLineBase):
    pass

class OrderLine(OrderLineBase):
    order_id: UUID
    updated_at: datetime
    synced: bool

    class Config:
        from_attributes = True

class OrderBase(BaseModel):
    customer: str = "Walk-in"
    items: int = Field(default=0, ge=0)
    subtotal: float = Field(default=0.0, ge=0)
    discount: float = Field(default=0.0, ge=0)
    tax: float = Field(default=0.0, ge=0)
    total: float = Field(default=0.0, ge=0)
    payment: str = Field(..., pattern="^(Cash|POS|Transfer)$")
    status: str = Field(..., pattern="^(completed|pending|refunded|cancelled)$")
    cashier: str = ""

class OrderCreate(OrderBase):
    order_lines: List[OrderLineCreate] = []

class OrderUpdate(OrderBase):
    customer: Optional[str] = None
    items: Optional[int] = None
    subtotal: Optional[float] = None
    discount: Optional[float] = None
    tax: Optional[float] = None
    total: Optional[float] = None
    payment: Optional[str] = None
    status: Optional[str] = None
    cashier: Optional[str] = None

class Order(OrderBase):
    id: UUID
    created_at: datetime
    updated_at: datetime
    synced: bool
    order_lines: List[OrderLine] = []

    class Config:
        from_attributes = True

# User schemas
class UserBase(BaseModel):
    username: str
    name: str
    role: str = Field(..., pattern="^(admin|sales)$")

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    password: Optional[str] = None

class User(UserBase):
    id: UUID
    updated_at: datetime
    synced: bool

    class Config:
        from_attributes = True

# Customer schemas
class CustomerBase(BaseModel):
    name: str
    email: str = ""
    phone: str = ""
    tier: str = Field(default="Regular", pattern="^(VIP|Loyal|Regular|New)$")
    visits: int = Field(default=0, ge=0)
    spent: float = Field(default=0.0, ge=0)

class CustomerCreate(CustomerBase):
    pass

class CustomerUpdate(CustomerBase):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    tier: Optional[str] = None
    visits: Optional[int] = None
    spent: Optional[float] = None

class Customer(CustomerBase):
    id: UUID
    updated_at: datetime
    synced: bool

    class Config:
        from_attributes = True

# Settings schemas
class SettingBase(BaseModel):
    store_name: str = ""
    store_address: str = ""
    email: str = ""
    phone: str = ""
    currency_type: str = "USD"
    tax_rate: float = Field(default=0.0, ge=0)
    receipt_footer: str = ""
    notify_low_stock: bool = True
    notify_orders: bool = True
    print_auto: bool = False
    accept_card: bool = True
    accept_pos: bool = True
    accept_transfer: bool = True

class SettingCreate(SettingBase):
    pass

class SettingUpdate(SettingBase):
    store_name: Optional[str] = None
    store_address: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    currency_type: Optional[str] = None
    tax_rate: Optional[float] = None
    receipt_footer: Optional[str] = None
    notify_low_stock: Optional[bool] = None
    notify_orders: Optional[bool] = None
    print_auto: Optional[bool] = None
    accept_card: Optional[bool] = None
    accept_pos: Optional[bool] = None
    accept_transfer: Optional[bool] = None

class Setting(SettingBase):
    id: UUID
    updated_at: datetime
    synced: bool

    class Config:
        from_attributes = True