from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import Customer
from app.schemas import Customer as CustomerSchema, CustomerCreate, CustomerUpdate
from app.crud import customer

router = APIRouter()

@router.get("/", response_model=List[CustomerSchema])
def read_customers(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    customers = customer.get_multi(db, skip=skip, limit=limit)
    return customers

@router.post("/", response_model=CustomerSchema)
def create_customer(customer_in: CustomerCreate, db: Session = Depends(get_db)):
    return customer.create(db, customer_in)

@router.get("/{customer_id}", response_model=CustomerSchema)
def read_customer(customer_id: str, db: Session = Depends(get_db)):
    db_customer = customer.get(db, id=customer_id)
    if db_customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    return db_customer

@router.put("/{customer_id}", response_model=CustomerSchema)
def update_customer(customer_id: str, customer_in: CustomerUpdate, db: Session = Depends(get_db)):
    db_customer = customer.get(db, id=customer_id)
    if db_customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer.update(db, db_customer, customer_in)

@router.delete("/{customer_id}")
def delete_customer(customer_id: str, db: Session = Depends(get_db)):
    db_customer = customer.remove(db, id=customer_id)
    if db_customer is None:
        raise HTTPException(status_code=404, detail="Customer not found")
    return {"message": "Customer deleted"}

@router.get("/sync/unsynced", response_model=List[CustomerSchema])
def get_unsynced_customers(db: Session = Depends(get_db)):
    return customer.get_unsynced(db)

@router.get("/sync/cloud", response_model=List[CustomerSchema])
def get_cloud_customers(db: Session = Depends(get_db)):
    """Pull all synced customers from cloud (for local sync)"""
    return customer.get_synced(db)

@router.get("/sync/cloud/since/{timestamp}", response_model=List[CustomerSchema])
def get_cloud_customers_since(timestamp: str, db: Session = Depends(get_db)):
    from datetime import datetime
    try:
        since = datetime.fromisoformat(timestamp.replace('Z', '+00:00'))
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid timestamp format")
    return customer.get_synced_since(db, since)

@router.post("/{customer_id}/sync")
def mark_customer_synced(customer_id: str, db: Session = Depends(get_db)):
    success = customer.mark_synced(db, customer_id)
    if not success:
        raise HTTPException(status_code=404, detail="Customer not found")
    return {"message": "Customer marked as synced"}