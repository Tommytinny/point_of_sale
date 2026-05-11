from sqlalchemy.orm import Session
from typing import Optional

from app.crud.base import CRUDBase
from app.models import Setting
from app.schemas import SettingCreate, SettingUpdate

class CRUDSetting(CRUDBase):
    def get_default(self, db: Session) -> Optional[Setting]:
        return db.query(Setting).filter(Setting.id == "default").first()

setting = CRUDSetting(Setting)