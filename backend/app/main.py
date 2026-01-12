from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.ask import router as ask_router
from app.api.documents import router as documents_router
from app.api.graph import router as graph_router
from app.api.search import router as search_router
from app.core.config import get_settings
from app.db.session import init_db
from app.services.storage import ensure_storage_dirs

settings = get_settings()

app = FastAPI(title=settings.app_name, version="0.6.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    ensure_storage_dirs()
    init_db()


@app.get("/")
def root():
    return {"status": "ok", "app": settings.app_name, "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok", "app": settings.app_name, "database": "postgresql+pgvector"}


app.include_router(documents_router, prefix=settings.api_prefix)
app.include_router(search_router, prefix=settings.api_prefix)
app.include_router(ask_router, prefix=settings.api_prefix)
app.include_router(graph_router, prefix=settings.api_prefix)
