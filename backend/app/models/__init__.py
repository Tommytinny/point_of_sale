import uuid
from datetime import datetime
from typing import Optional

from sqlmodel import Field, Relationship, SQLModel


# Base model with common fields for all database models
class BaseModel(SQLModel):
    """Base model with common fields for all database models."""
    
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    synced: bool = Field(default=False)


# Product model
class Product(BaseModel, table=True):
    __tablename__ = "products"
    
    sku: str = Field(index=True)
    name: str
    price: float = Field(default=0.0)
    cost: float = Field(default=0.0)
    category: str = Field(default="")
    stock: int = Field(default=0)
    reorder: int = Field(default=0)
    emoji: str = Field(default="")
    image: str = Field(default="")


# Category model
class Category(BaseModel, table=True):
    __tablename__ = "categories"
    
    name: str
    emoji: str = Field(default="")
    products: int = Field(default=0)
    revenue: float = Field(default=0.0)
    color: str = Field(default="")


# Order Line model
class OrderLine(BaseModel, table=True):
    __tablename__ = "order_lines"
    
    order_id: uuid.UUID = Field(foreign_key="orders.id")
    name: str
    price: float = Field(default=0.0)
    qty: int = Field(default=1)
    emoji: str = Field(default="")
    
    order: Optional["Order"] = Relationship(back_populates="order_lines")


# Order model
class Order(BaseModel, table=True):
    __tablename__ = "orders"
    
    customer: str = Field(default="Walk-in")
    items: int = Field(default=0)
    subtotal: float = Field(default=0.0)
    discount: float = Field(default=0.0)
    tax: float = Field(default=0.0)
    total: float = Field(default=0.0)
    payment: str  # 'Cash', 'POS', 'Transfer'
    status: str  # 'completed', 'pending', 'refunded', 'cancelled'
    cashier: str = Field(default="")
    
    order_lines: list[OrderLine] = Relationship(back_populates="order", cascade_delete=True)


# User model
class User(BaseModel, table=True):
    __tablename__ = "users"
    
    username: str = Field(index=True, unique=True)
    password: str
    name: str
    role: str  # 'admin', 'sales'


# Customer model
class Customer(BaseModel, table=True):
    __tablename__ = "customers"
    
    name: str
    email: str = Field(default="")
    phone: str = Field(default="")
    tier: str = Field(default="Regular")
    visits: int = Field(default=0)
    spent: float = Field(default=0.0)


# Setting model
class Setting(BaseModel, table=True):
    __tablename__ = "settings"
    
    store_name: str = Field(default="")
    store_address: str = Field(default="")
    email: str = Field(default="")
    phone: str = Field(default="")
    currency_type: str = Field(default="USD")
    tax_rate: float = Field(default=0.0)
    receipt_footer: str = Field(default="")
    notify_low_stock: bool = Field(default=True)
    notify_orders: bool = Field(default=True)
    print_auto: bool = Field(default=False)
    accept_card: bool = Field(default=True)
    accept_pos: bool = Field(default=True)
    accept_transfer: bool = Field(default=True)