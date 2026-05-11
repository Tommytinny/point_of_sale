from sqlalchemy.orm import Session
from typing import List, Optional

from app.crud.base import CRUDBase
from app.models import Customer
from app.schemas import CustomerCreate, CustomerUpdate

class CRUDCustomer(CRUDBase):
    def search(self, db: Session, query: str, skip: int = 0, limit: int = 100) -> List[Customer]:
        return db.query(Customer).filter(
            (Customer.name.ilike(f"%{query}%")) |
            (Customer.email.ilike(f"%{query}%")) |
            (Customer.phone.ilike(f"%{query}%"))
        ).offset(skip).limit(limit).all()

customer = CRUDCustomer(Customer)