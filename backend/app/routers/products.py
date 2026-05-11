from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import Product
from app.schemas import Product as ProductSchema, ProductCreate, ProductUpdate
from app.crud import product

router = APIRouter()

@router.get("/", response_model=List[ProductSchema])
def read_products(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    products = product.get_multi(db, skip=skip, limit=limit)
    return products

@router.post("/", response_model=ProductSchema)
def create_product(product_in: ProductCreate, db: Session = Depends(get_db)):
    return product.create(db, product_in)

@router.get("/{product_id}", response_model=ProductSchema)
def read_product(product_id: str, db: Session = Depends(get_db)):
    db_product = product.get(db, id=product_id)
    if db_product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return db_product

@router.put("/{product_id}", response_model=ProductSchema)
def update_product(product_id: str, product_in: ProductUpdate, db: Session = Depends(get_db)):
    db_product = product.get(db, id=product_id)
    if db_product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return product.update(db, db_product, product_in)

@router.delete("/{product_id}")
def delete_product(product_id: str, db: Session = Depends(get_db)):
    db_product = product.remove(db, id=product_id)
    if db_product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted"}

@router.get("/sync/unsynced", response_model=List[ProductSchema])
def get_unsynced_products(db: Session = Depends(get_db)):
    return product.get_unsynced(db)

@router.get("/sync/cloud", response_model=List[ProductSchema])
def get_cloud_products(db: Session = Depends(get_db)):
    """Pull all synced products from cloud (for local sync)"""
    return product.get_synced(db)

@router.get("/sync/cloud/since/{timestamp}", response_model=List[ProductSchema])
def get_cloud_products_since(timestamp: str, db: Session = Depends(get_db)):
    from datetime import datetime
    try:
        since = datetime.fromisoformat(timestamp.replace('Z', '+00:00'))
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid timestamp format")
    return product.get_synced_since(db, since)

@router.post("/{product_id}/sync")
def mark_product_synced(product_id: str, db: Session = Depends(get_db)):
    success = product.mark_synced(db, product_id)
    if not success:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product marked as synced"}