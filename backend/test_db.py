#!/usr/bin/env python3
from app.database import engine
from sqlalchemy import text

try:
    with engine.connect() as conn:
        result = conn.execute(text("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';"))
        tables = [row[0] for row in result]
        print("Database connection successful!")
        print(f"Tables found: {tables}")
        if 'products' in tables:
            print("✅ Migration successful - tables created!")
        else:
            print("❌ Migration may have failed - no tables found")
except Exception as e:
    print(f"❌ Database connection failed: {e}")