from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import User
from app.schemas import User as UserSchema, UserCreate, UserUpdate
from app.crud.users import user

router = APIRouter()

@router.get("/", response_model=List[UserSchema])
def read_users(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    users = user.get_multi(db, skip=skip, limit=limit)
    return users

@router.post("/", response_model=UserSchema)
def create_user(user_in: UserCreate, db: Session = Depends(get_db)):
    # Check if username already exists
    existing_user = user.get_by_username(db, user_in.username)
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    return user.create(db, user_in)

@router.get("/{username}", response_model=UserSchema)
def read_user(username: str, db: Session = Depends(get_db)):
    db_user = user.get_by_username(db, username)
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return db_user

@router.put("/{username}", response_model=UserSchema)
def update_user(username: str, user_in: UserUpdate, db: Session = Depends(get_db)):
    db_user = user.get_by_username(db, username)
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user.update(db, db_user, user_in)

@router.delete("/{username}")
def delete_user(username: str, db: Session = Depends(get_db)):
    db_user = user.get_by_username(db, username)
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(db_user)
    db.commit()
    return {"message": "User deleted"}

@router.get("/sync/unsynced", response_model=List[UserSchema])
def get_unsynced_users(db: Session = Depends(get_db)):
    return user.get_unsynced(db)

@router.post("/{username}/sync")
def mark_user_synced(username: str, db: Session = Depends(get_db)):
    db_user = user.get_by_username(db, username)
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    db_user.synced = True
    db.commit()
    return {"message": "User marked as synced"}