from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timedelta

from app.crud.base import CRUDBase
from app.models import Order, OrderLine
from app.schemas import OrderCreate, OrderUpdate

class CRUDOrder(CRUDBase):
    def get_with_lines(self, db: Session, id: str) -> Optional[Order]:
        return db.query(Order).filter(Order.id == id).first()

    def get_by_status(self, db: Session, status: str) -> List[Order]:
        return db.query(Order).filter(Order.status == status).all()

    def get_by_date_range(self, db: Session, start_date: datetime, end_date: datetime) -> List[Order]:
        return db.query(Order).filter(
            Order.created_at >= start_date,
            Order.created_at <= end_date
        ).all()

    def create_with_lines(self, db: Session, obj_in: OrderCreate) -> Order:
        # Create order
        order_data = obj_in.dict(exclude={"order_lines"})
        db_order = Order(**order_data)
        db.add(db_order)

        # Create order lines
        for line_data in obj_in.order_lines:
            line_data_dict = line_data.dict()
            line_data_dict["order_id"] = db_order.id
            db_line = OrderLine(**line_data_dict)
            db.add(db_line)

        db.commit()
        db.refresh(db_order)
        return db_order

order = CRUDOrder(Order)