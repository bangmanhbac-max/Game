from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from ..core.config import settings

# Configure SQLite or PostgreSQL/MySQL engine
connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
elif "psycopg" in settings.DATABASE_URL and "-pooler" in settings.DATABASE_URL:
    # Disable server-side prepared statements when connecting via Neon/PgBouncer transaction pooler
    connect_args = {"prepare_threshold": None}

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    """Dependency cung cấp SQLAlchemy database session cho từng HTTP request"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
