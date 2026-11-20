"""Alembic migration environment for JADE CAIRO PANELS."""

import os
from logging.config import fileConfig

from alembic import context
from sqlalchemy.engine import make_url

from app.database import Base, create_database_engine
import app.models

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)


def get_database_url():
    environment = os.environ.get(
        "APP_ENV", "development"
    ).strip().lower()

    if environment == "development":
        from config.development import DevelopmentConfig

        return os.environ.get(
            "DATABASE_URL",
            DevelopmentConfig.DATABASE_URL,
        )

    if environment == "production":
        if os.environ.get("ALLOW_PRODUCTION_MIGRATIONS") != "1":
            raise RuntimeError(
                "Production migrations are blocked. "
                "Set ALLOW_PRODUCTION_MIGRATIONS=1 "
                "to explicitly allow them."
            )

        from config.production import ProductionConfig

        ProductionConfig.validate()
        return ProductionConfig.DATABASE_URL

    raise RuntimeError(
        f"Unsupported APP_ENV: {environment}"
    )


target_metadata = Base.metadata


def run_migrations_offline():
    url = get_database_url()
    is_sqlite = make_url(url).get_backend_name() == "sqlite"

    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
        render_as_batch=is_sqlite,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online():
    url = get_database_url()
    engine = create_database_engine(url)

    try:
        with engine.connect() as connection:
            context.configure(
                connection=connection,
                target_metadata=target_metadata,
                compare_type=True,
                render_as_batch=(
                    connection.dialect.name == "sqlite"
                ),
            )

            with context.begin_transaction():
                context.run_migrations()
    finally:
        engine.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
