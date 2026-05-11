from typing import List, Optional, Type, TypeVar
from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_

from sqlmodel import SQLModel

ModelType = TypeVar("ModelType", bound=SQLModel)

class CRUDBase:
    def __init__(self, model: Type[ModelType]):
        self.model = model

    def get(self, db: Session, id: str) -> Optional[ModelType]:
        return db.query(self.model).filter(self.model.id == id).first()

    def get_multi(self, db: Session, skip: int = 0, limit: int = 100) -> List[ModelType]:
        return db.query(self.model).offset(skip).limit(limit).all()

    def create(self, db: Session, obj_in) -> ModelType:
        db_obj = self.model(**obj_in.dict())
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def update(self, db: Session, db_obj: ModelType, obj_in) -> ModelType:
        update_data = obj_in.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(db_obj, field, value)
        if hasattr(db_obj, "updated_at"):
            db_obj.updated_at = datetime.utcnow()
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def remove(self, db: Session, id: str) -> Optional[ModelType]:
        obj = db.query(self.model).filter(self.model.id == id).first()
        if obj:
            db.delete(obj)
            db.commit()
        return obj

    def get_unsynced(self, db: Session) -> List[ModelType]:
        return db.query(self.model).filter(self.model.synced == False).all()

    def get_synced(self, db: Session) -> List[ModelType]:
        return db.query(self.model).filter(self.model.synced == True).all()

    def get_synced_since(self, db: Session, since: datetime) -> List[ModelType]:
        return db.query(self.model).filter(self.model.synced == True, self.model.updated_at >= since).all()

    def mark_synced(self, db: Session, id: str) -> bool:
        obj = db.query(self.model).filter(self.model.id == id).first()
        if obj:
            obj.synced = True
            db.commit()
            return True
        return False