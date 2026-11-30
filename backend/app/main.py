from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from .core.config import settings
from .db.init_db import init_db
from .db.session import engine
from .api.v1 import upload, generate, decks, auth, games, documents, chat, community, contact, admin_db

# Tự động khởi tạo Database và seed dữ liệu ban đầu
init_db()

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend API cho hệ thống học tập trò chơi hóa bằng AI (Auth, Database, VLM Engine, 3D Granny Escape, Web Admin)",
    version="2.2.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Routers
app.include_router(auth.router, prefix=f"{settings.API_V1_STR}", tags=["Authentication"])
app.include_router(upload.router, prefix=f"{settings.API_V1_STR}", tags=["Upload & Parse"])
app.include_router(generate.router, prefix=f"{settings.API_V1_STR}", tags=["AI Content Generator"])
app.include_router(decks.router, prefix=f"{settings.API_V1_STR}", tags=["Learning Decks"])
app.include_router(games.router, prefix=f"{settings.API_V1_STR}", tags=["Games & Leaderboard"])
app.include_router(documents.router, prefix=f"{settings.API_V1_STR}", tags=["Documents Management"])
app.include_router(chat.router, prefix=f"{settings.API_V1_STR}", tags=["AI Copilot & World Chat"])
app.include_router(community.router, prefix=f"{settings.API_V1_STR}", tags=["Community & Friends"])
app.include_router(contact.router, prefix=f"{settings.API_V1_STR}", tags=["Contact & Support"])
app.include_router(admin_db.router, prefix=f"{settings.API_V1_STR}", tags=["Web Database Admin"])


@app.get("/")
async def root():
    return {
        "status": "online",
        "service": settings.PROJECT_NAME,
        "database": "connected",
        "database_dialect": engine.dialect.name,
        "auth": "JWT enabled",
        "docs_url": "/docs"
    }


@app.get("/health")
@app.get(f"{settings.API_V1_STR}/health")
async def health_check():
    """Health check endpoint for cloud hosts (Render/Koyeb/HuggingFace) & DB ping"""
    db_ok = False
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            db_ok = True
    except Exception:
        db_ok = False
    return {
        "status": "ok" if db_ok else "degraded",
        "database": "connected" if db_ok else "error",
        "dialect": engine.dialect.name
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
