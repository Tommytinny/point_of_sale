# POS Cloud Sync Backend

FastAPI backend for Point of Sale cloud synchronization.

## Features

- RESTful API for POS data management
- PostgreSQL database with SQLAlchemy ORM
- Pydantic schemas for data validation
- Sync tracking for cloud synchronization
- CORS enabled for frontend integration

## Setup

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Set up environment variables:
```bash
export DATABASE_URL="postgresql://user:password@localhost/pos_db"
```

3. Run the server:
```bash
uvicorn app.main:app --reload
```

## API Endpoints

- `/api/v1/products/` - Product management
- `/api/v1/categories/` - Category management
- `/api/v1/orders/` - Order management
- `/api/v1/customers/` - Customer management
- `/api/v1/users/` - User management
- `/api/v1/settings/` - Settings management

Each endpoint supports:
- `GET /` - List items
- `POST /` - Create item
- `GET /{id}` - Get specific item
- `PUT /{id}` - Update item
- `DELETE /{id}` - Delete item
- `GET /sync/unsynced` - Get unsynced items
- `POST /{id}/sync` - Mark item as synced

## Database Schema

The backend mirrors the local SQLite schema with these tables:
- products
- categories
- orders
- order_lines
- users
- customers
- settings

All tables include a `synced` boolean field for tracking synchronization status.

## Development

The API documentation is available at `http://localhost:8000/docs` when running with automatic docs enabled.