import json
from functools import lru_cache
from pathlib import Path
from typing import Annotated
from urllib.parse import quote_plus

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Configuración de la aplicación cargada desde variables de entorno."""

    app_name: str = "SmartPrint Predict API"
    database_url: str | None = Field(default=None, alias="DATABASE_URL")
    db_host: str | None = Field(default=None, alias="DB_HOST")
    db_port: int = Field(default=5432, alias="DB_PORT")
    db_name: str | None = Field(default=None, alias="DB_NAME")
    db_user: str | None = Field(default=None, alias="DB_USER")
    db_password: str | None = Field(default=None, alias="DB_PASSWORD")
    db_sslmode: str | None = Field(default=None, alias="DB_SSLMODE")

    secret_key: str = Field(
        default="change-this-secret-key-in-env",
        alias="SECRET_KEY",
    )
    environment: str = Field(default="development", alias="ENVIRONMENT")
    cors_origins: Annotated[list[str], NoDecode, Field(alias="CORS_ORIGINS")] = [
        "http://localhost:5173"
    ]
    cors_origin_regex: str | None = Field(default=None, alias="CORS_ORIGIN_REGEX")

    @property
    def resolved_database_url(self) -> str:
        """Resuelve la URL de conexión desde DATABASE_URL o desde variables DB_* separadas."""
        if self.database_url and self.database_url.strip():
            return self.database_url.strip()

        if self.db_host and self.db_user and self.db_name:
            user_enc = quote_plus(self.db_user.strip())
            pass_enc = quote_plus((self.db_password or "").strip())
            host = self.db_host.strip()
            db_name = self.db_name.strip()
            url = f"postgresql+psycopg://{user_enc}:{pass_enc}@{host}:{self.db_port}/{db_name}"
            if self.db_sslmode and self.db_sslmode.strip():
                url = f"{url}?sslmode={self.db_sslmode.strip()}"
            return url

        return "postgresql+psycopg://postgres:postgres@localhost:5432/smartprint_db"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: object) -> list[str]:
        if value is None:
            return ["http://localhost:5173"]
        if isinstance(value, list):
            return [
                str(item).strip().rstrip("/") for item in value if str(item).strip()
            ]
        if isinstance(value, str):
            cleaned = value.strip()
            if not cleaned:
                return ["http://localhost:5173"]
            if cleaned.startswith("["):
                parsed = json.loads(cleaned)
                if isinstance(parsed, list):
                    return [
                        str(item).strip().rstrip("/")
                        for item in parsed
                        if str(item).strip()
                    ]
            return [
                origin.strip().rstrip("/")
                for origin in cleaned.split(",")
                if origin.strip()
            ]
        return ["http://localhost:5173"]

    model_config = SettingsConfigDict(
        env_file=BACKEND_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )


@lru_cache
def get_settings() -> Settings:
    """Devuelve una instancia cacheada de la configuración."""

    return Settings()


settings = get_settings()
