from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import logging

from app.database import engine
from app.routers import products, categories, orders, customers, users, settings

logger = logging.getLogger(__name__)

# Database tables are managed by Alembic migrations
# No need for manual table creation

app = FastAPI(
    title="POS Cloud Sync API",
    description="FastAPI backend for Point of Sale cloud synchronization",
    version="1.0.0",
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(products, prefix="/api/v1/products", tags=["products"])
app.include_router(categories, prefix="/api/v1/categories", tags=["categories"])
app.include_router(orders, prefix="/api/v1/orders", tags=["orders"])
app.include_router(customers, prefix="/api/v1/customers", tags=["customers"])
app.include_router(users, prefix="/api/v1/users", tags=["users"])
app.include_router(settings, prefix="/api/v1/settings", tags=["settings"])

@app.get("/")
async def root():
    return {"message": "POS Cloud Sync API"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}