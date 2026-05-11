from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import Category
from app.schemas import Category as CategorySchema, CategoryCreate, CategoryUpdate
from app.crud import category

router = APIRouter()

@router.get("/", response_model=List[CategorySchema])
def read_categories(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    categories = category.get_multi(db, skip=skip, limit=limit)
    return categories

@router.post("/", response_model=CategorySchema)
def create_category(category_in: CategoryCreate, db: Session = Depends(get_db)):
    return category.create(db, category_in)

@router.get("/{category_id}", response_model=CategorySchema)
def read_category(category_id: str, db: Session = Depends(get_db)):
    db_category = category.get(db, id=category_id)
    if db_category is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return db_category

@router.put("/{category_id}", response_model=CategorySchema)
def update_category(category_id: str, category_in: CategoryUpdate, db: Session = Depends(get_db)):
    db_category = category.get(db, id=category_id)
    if db_category is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return category.update(db, db_category, category_in)

@router.delete("/{category_id}")
def delete_category(category_id: str, db: Session = Depends(get_db)):
    db_category = category.remove(db, id=category_id)
    if db_category is None:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted"}

@router.get("/sync/unsynced", response_model=List[CategorySchema])
def get_unsynced_categories(db: Session = Depends(get_db)):
    return category.get_unsynced(db)

@router.get("/sync/cloud", response_model=List[CategorySchema])
def get_cloud_categories(db: Session = Depends(get_db)):
    """Pull all synced categories from cloud (for local sync)"""
    return category.get_synced(db)

@router.get("/sync/cloud/since/{timestamp}", response_model=List[CategorySchema])
def get_cloud_categories_since(timestamp: str, db: Session = Depends(get_db)):
    from datetime import datetime
    try:
        since = datetime.fromisoformat(timestamp.replace('Z', '+00:00'))
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid timestamp format")
    return category.get_synced_since(db, since)

@router.post("/{category_id}/sync")
def mark_category_synced(category_id: str, db: Session = Depends(get_db)):
    success = category.mark_synced(db, category_id)
    if not success:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category marked as synced"}