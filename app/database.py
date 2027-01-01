"""Database engine and session management."""

from sqlalchemy import create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.orm import DeclarativeBase, sessionmaker


class Base(DeclarativeBase):
    """Base class for application database models."""


def create_database_engine(database_url: str):
    """Create a database engine for SQLite or PostgreSQL."""

    if not database_url:
        raise ValueError("DATABASE_URL is required")

    url = make_url(database_url)

    engine_options = {
        "pool_pre_ping": True,
        "echo": False,
    }

    if url.get_backend_name() == "sqlite":
        engine_options["connect_args"] = {"timeout": 20, "check_same_thread": False}

    engine = create_engine(database_url, **engine_options)

    if url.get_backend_name() == "sqlite":

        @event.listens_for(engine, "connect")
        def enable_sqlite_foreign_keys(
            dbapi_connection,
            connection_record,
        ):
            cursor = dbapi_connection.cursor()
            database_path = dbapi_connection.execute("PRAGMA database_list").fetchone()[2]
            if database_path:
                cursor.execute("PRAGMA journal_mode=WAL")
                cursor.execute("PRAGMA synchronous=NORMAL")
                cursor.execute("PRAGMA cache_size=-32000")
                cursor.execute("PRAGMA temp_store=MEMORY")
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.execute("PRAGMA busy_timeout=15000")
            cursor.close()
    return engine


def create_session_factory(engine):
    """Create a session factory bound to the supplied engine."""

    return sessionmaker(
        bind=engine,
        autoflush=False,
        expire_on_commit=False,
    )
