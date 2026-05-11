from sqlalchemy.orm import Session
from typing import List, Optional

from app.crud.base import CRUDBase
from app.models import Product
from app.schemas import ProductCreate, ProductUpdate

class CRUDProduct(CRUDBase):
    def get_by_sku(self, db: Session, sku: str) -> Optional[Product]:
        return db.query(Product).filter(Product.sku == sku).first()

    def get_by_category(self, db: Session, category: str) -> List[Product]:
        return db.query(Product).filter(Product.category == category).all()

    def search(self, db: Session, query: str, skip: int = 0, limit: int = 100) -> List[Product]:
        return db.query(Product).filter(
            (Product.name.ilike(f"%{query}%")) |
            (Product.sku.ilike(f"%{query}%"))
        ).offset(skip).limit(limit).all()

product = CRUDProduct(Product)