from sqlalchemy.orm import Session
from typing import List, Optional

from app.crud.base import CRUDBase
from app.models import Category
from app.schemas import CategoryCreate, CategoryUpdate

class CRUDCategory(CRUDBase):
    def get_by_name(self, db: Session, name: str) -> Optional[Category]:
        return db.query(Category).filter(Category.name == name).first()

category = CRUDCategory(Category)