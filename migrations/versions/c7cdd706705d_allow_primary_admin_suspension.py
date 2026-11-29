
"""Allow primary Admin suspension while preserving account protection.

Revision ID: c7cdd706705d
Revises: b8c41e2d9f60
"""

from typing import Sequence, Union

from alembic import op


revision: str = "c7cdd706705d"
down_revision: Union[str, Sequence[str], None] = "b8c41e2d9f60"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "sqlite":
        op.execute(
            "DROP TRIGGER IF EXISTS protect_primary_admin_identity"
        )

        op.execute("""
            CREATE TRIGGER protect_primary_admin_identity
            BEFORE UPDATE OF id, role, username ON users
            WHEN OLD.role = 'admin'
            AND (
                NEW.id IS NOT OLD.id
                OR NEW.role IS NOT OLD.role
                OR NEW.username IS NOT OLD.username
            )
            BEGIN
                SELECT RAISE(
                    ABORT,
                    'primary_admin_identity_immutable'
                );
            END;
        """)

        op.execute("""
            CREATE TRIGGER prevent_primary_admin_soft_delete
            BEFORE UPDATE OF status ON users
            WHEN OLD.role = 'admin'
            AND NEW.status = 'deleted'
            BEGIN
                SELECT RAISE(
                    ABORT,
                    'primary_admin_cannot_be_deleted'
                );
            END;
        """)

    elif dialect == "postgresql":
        op.execute(
            "DROP TRIGGER IF EXISTS protect_primary_admin_identity ON users"
        )

        op.execute("""
            CREATE OR REPLACE FUNCTION protect_primary_admin_identity_fn()
            RETURNS trigger
            LANGUAGE plpgsql
            AS $$
            BEGIN
                IF OLD.role = 'admin' AND (
                    NEW.id IS DISTINCT FROM OLD.id
                    OR NEW.role IS DISTINCT FROM OLD.role
                    OR NEW.username IS DISTINCT FROM OLD.username
                ) THEN
                    RAISE EXCEPTION
                        'primary_admin_identity_immutable';
                END IF;

                IF OLD.role = 'admin'
                   AND NEW.status = 'deleted' THEN
                    RAISE EXCEPTION
                        'primary_admin_cannot_be_deleted';
                END IF;

                RETURN NEW;
            END;
            $$;
        """)

        op.execute("""
            CREATE TRIGGER protect_primary_admin_identity
            BEFORE UPDATE OF id, role, username, status ON users
            FOR EACH ROW
            EXECUTE FUNCTION protect_primary_admin_identity_fn();
        """)

    else:
        raise RuntimeError(
            f"Unsupported database dialect: {dialect}"
        )


def downgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "sqlite":
        op.execute(
            "DROP TRIGGER IF EXISTS prevent_primary_admin_soft_delete"
        )

        op.execute(
            "DROP TRIGGER IF EXISTS protect_primary_admin_identity"
        )

        op.execute("""
            CREATE TRIGGER protect_primary_admin_identity
            BEFORE UPDATE OF id, role, status, username ON users
            WHEN OLD.role = 'admin'
            AND (
                NEW.id IS NOT OLD.id
                OR NEW.role IS NOT OLD.role
                OR NEW.status IS NOT OLD.status
                OR NEW.username IS NOT OLD.username
            )
            BEGIN
                SELECT RAISE(
                    ABORT,
                    'primary_admin_identity_immutable'
                );
            END;
        """)

    elif dialect == "postgresql":
        op.execute(
            "DROP TRIGGER IF EXISTS protect_primary_admin_identity ON users"
        )

        op.execute("""
            CREATE OR REPLACE FUNCTION protect_primary_admin_identity_fn()
            RETURNS trigger
            LANGUAGE plpgsql
            AS $$
            BEGIN
                IF OLD.role = 'admin' AND (
                    NEW.id IS DISTINCT FROM OLD.id
                    OR NEW.role IS DISTINCT FROM OLD.role
                    OR NEW.status IS DISTINCT FROM OLD.status
                    OR NEW.username IS DISTINCT FROM OLD.username
                ) THEN
                    RAISE EXCEPTION
                        'primary_admin_identity_immutable';
                END IF;

                RETURN NEW;
            END;
            $$;
        """)

        op.execute("""
            CREATE TRIGGER protect_primary_admin_identity
            BEFORE UPDATE OF id, role, status, username ON users
            FOR EACH ROW
            EXECUTE FUNCTION protect_primary_admin_identity_fn();
        """)

    else:
        raise RuntimeError(
            f"Unsupported database dialect: {dialect}"
        )
