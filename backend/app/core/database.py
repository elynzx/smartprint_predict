from collections.abc import Generator
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


def normalize_database_url(raw_url: str, sslmode_override: str | None = None) -> str:
    """Normaliza URLs de PostgreSQL (Enzonic/Supabase/Render) para usar psycopg v3 y SSL."""
    url = raw_url.strip()

    if url.startswith("postgres://"):
        url = "postgresql+psycopg://" + url[len("postgres://") :]
    elif url.startswith("postgresql://"):
        url = "postgresql+psycopg://" + url[len("postgresql://") :]

    if not url.startswith("postgresql+psycopg://"):
        return url

    parts = urlsplit(url)
    host = (parts.hostname or "").lower()
    is_local = host in {"localhost", "127.0.0.1", "::1", ""}

    query_params = dict(parse_qsl(parts.query, keep_blank_values=True))
    if sslmode_override and sslmode_override.strip():
        query_params["sslmode"] = sslmode_override.strip()
    elif not is_local and "sslmode" not in query_params:
        query_params["sslmode"] = "require"

    if query_params:
        url = urlunsplit(parts._replace(query=urlencode(query_params)))

    return url


def _build_connect_args(normalized_url: str) -> dict[str, Any]:
    """Configura opciones de psycopg compatibles con poolers PgBouncer (Enzonic/Supabase)."""
    if not normalized_url.startswith("postgresql+psycopg://"):
        return {}

    parts = urlsplit(normalized_url)
    host = (parts.hostname or "").lower()
    if "-pooler." in host or "pooler." in host:
        return {"prepare_threshold": None}
    return {}


class Base(DeclarativeBase):
    """Clase base para todos los modelos ORM."""


DATABASE_URL = normalize_database_url(
    settings.resolved_database_url,
    sslmode_override=settings.db_sslmode,
)
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=300,
    connect_args=_build_connect_args(DATABASE_URL),
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db() -> Generator[Session, None, None]:
    """Proporciona una sesión de base de datos a los endpoints."""

    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
