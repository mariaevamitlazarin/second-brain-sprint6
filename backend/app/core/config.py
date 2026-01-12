from functools import lru_cache
from typing import List

from pydantic import BaseSettings


class Settings(BaseSettings):
    app_name: str = "Second Brain API"
    api_prefix: str = "/api"
    database_url: str = "postgresql+psycopg2://secondbrain:secondbrain@localhost:5432/secondbrain"
    backend_cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    storage_dir: str = "../storage"
    upload_dir: str = "../storage/uploads"
    extracted_dir: str = "../storage/extracted"

    embedding_dimensions: int = 384
    openai_api_key: str = ""
    openai_embedding_model: str = "text-embedding-3-small"
    llm_model: str = "gpt-4o-mini"

    class Config:
        env_file = ".env"
        case_sensitive = False

    @property
    def cors_origins(self) -> List[str]:
        return [origin.strip() for origin in self.backend_cors_origins.split(",") if origin.strip()]


@lru_cache()
def get_settings() -> Settings:
    return Settings()
