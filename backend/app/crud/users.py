from sqlalchemy.orm import Session
from typing import Optional

from app.crud.base import CRUDBase
from app.models import User
from app.schemas import UserCreate, UserUpdate

class CRUDUser(CRUDBase):
    def get_by_username(self, db: Session, username: str) -> Optional[User]:
        return db.query(User).filter(User.username == username).first()

    def authenticate(self, db: Session, username: str, password: str) -> Optional[User]:
        user = self.get_by_username(db, username)
        if user and user.password == password:  # In production, use proper password hashing
            return user
        return None

user = CRUDUser(User)