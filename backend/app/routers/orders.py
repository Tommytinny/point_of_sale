from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import Order
from app.schemas import Order as OrderSchema, OrderCreate, OrderUpdate
from app.crud import order

router = APIRouter()

@router.get("/", response_model=List[OrderSchema])
def read_orders(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    orders = order.get_multi(db, skip=skip, limit=limit)
    return orders

@router.post("/", response_model=OrderSchema)
def create_order(order_in: OrderCreate, db: Session = Depends(get_db)):
    return order.create_with_lines(db, order_in)

@router.get("/{order_id}", response_model=OrderSchema)
def read_order(order_id: str, db: Session = Depends(get_db)):
    db_order = order.get_with_lines(db, id=order_id)
    if db_order is None:
        raise HTTPException(status_code=404, detail="Order not found")
    return db_order

@router.put("/{order_id}", response_model=OrderSchema)
def update_order(order_id: str, order_in: OrderUpdate, db: Session = Depends(get_db)):
    db_order = order.get(db, id=order_id)
    if db_order is None:
        raise HTTPException(status_code=404, detail="Order not found")
    return order.update(db, db_order, order_in)

@router.delete("/{order_id}")
def delete_order(order_id: str, db: Session = Depends(get_db)):
    db_order = order.remove(db, id=order_id)
    if db_order is None:
        raise HTTPException(status_code=404, detail="Order not found")
    return {"message": "Order deleted"}

@router.get("/sync/unsynced", response_model=List[OrderSchema])
def get_unsynced_orders(db: Session = Depends(get_db)):
    return order.get_unsynced(db)

@router.get("/sync/cloud", response_model=List[OrderSchema])
def get_cloud_orders(db: Session = Depends(get_db)):
    """Pull all synced orders from cloud (for local sync)"""
    synced_orders = order.get_synced(db)
    return [order.get_with_lines(db, id=o.id) for o in synced_orders]

@router.get("/sync/cloud/since/{timestamp}", response_model=List[OrderSchema])
def get_cloud_orders_since(timestamp: str, db: Session = Depends(get_db)):
    from datetime import datetime
    try:
        since = datetime.fromisoformat(timestamp.replace('Z', '+00:00'))
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid timestamp format")
    synced_orders = order.get_synced_since(db, since)
    return [order.get_with_lines(db, id=o.id) for o in synced_orders]

@router.post("/{order_id}/sync")
def mark_order_synced(order_id: str, db: Session = Depends(get_db)):
    success = order.mark_synced(db, order_id)
    if not success:
        raise HTTPException(status_code=404, detail="Order not found")
    return {"message": "Order marked as synced"}