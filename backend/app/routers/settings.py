from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import Setting
from app.schemas import Setting as SettingSchema, SettingCreate, SettingUpdate
from app.crud import setting

router = APIRouter()

@router.get("/", response_model=SettingSchema)
def read_settings(db: Session = Depends(get_db)):
    db_setting = setting.get_default(db)
    if db_setting is None:
        # Create default settings if not exists
        default_setting = SettingCreate()
        return setting.create(db, default_setting)
    return db_setting


@router.get("/default", response_model=SettingSchema)
def read_settings_default(db: Session = Depends(get_db)):
    return read_settings(db)

@router.put("/", response_model=SettingSchema)
def update_settings(setting_in: SettingUpdate, db: Session = Depends(get_db)):
    db_setting = setting.get_default(db)
    if db_setting is None:
        # Create if not exists
        return setting.create(db, SettingCreate(**setting_in.dict()))
    return setting.update(db, db_setting, setting_in)


@router.put("/default", response_model=SettingSchema)
def update_settings_default(setting_in: SettingUpdate, db: Session = Depends(get_db)):
    return update_settings(setting_in, db)

@router.get("/sync/unsynced", response_model=List[SettingSchema])
def get_unsynced_settings(db: Session = Depends(get_db)):
    return setting.get_unsynced(db)

@router.get("/sync/cloud", response_model=List[SettingSchema])
def get_cloud_settings(db: Session = Depends(get_db)):
    """Pull all synced settings from cloud (for local sync)"""
    return setting.get_synced(db)

@router.get("/sync/cloud/since/{timestamp}", response_model=List[SettingSchema])
def get_cloud_settings_since(timestamp: str, db: Session = Depends(get_db)):
    from datetime import datetime
    try:
        since = datetime.fromisoformat(timestamp.replace('Z', '+00:00'))
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid timestamp format")
    return setting.get_synced_since(db, since)

@router.post("/sync")
def mark_settings_synced(db: Session = Depends(get_db)):
    success = setting.mark_synced(db, "default")
    if not success:
        raise HTTPException(status_code=404, detail="Settings not found")
    return {"message": "Settings marked as synced"}