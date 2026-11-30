import os
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()


def _normalize_database_url(raw_url: str) -> str:
    url = (raw_url or "sqlite:///./eduplay.db").strip()
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]
    return url


def _parse_allowed_origins(raw_origins: str) -> list[str]:
    cleaned = (raw_origins or "*").strip()
    if not cleaned or cleaned == "*":
        return ["*"]
    return [origin.strip().rstrip("/") for origin in cleaned.split(",") if origin.strip()]


class Settings(BaseModel):
    PROJECT_NAME: str = os.getenv("PROJECT_NAME", "AI EduPlay Backend")
    API_V1_STR: str = "/api/v1"
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    ALLOWED_ORIGINS: list[str] = _parse_allowed_origins(os.getenv("ALLOWED_ORIGINS", "*"))
    
    # Database Configuration (SQLite local or PostgreSQL on Neon/Supabase)
    DATABASE_URL: str = _normalize_database_url(os.getenv("DATABASE_URL", "sqlite:///./eduplay.db"))
    
    # JWT Authentication Configuration
    SECRET_KEY: str = os.getenv("SECRET_KEY", "eduplay-super-secret-key-avengers-4k-2026-gamified-learning")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days token expiration
    
    # Uploads directory
    UPLOAD_DIR: str = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads")

settings = Settings()

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
