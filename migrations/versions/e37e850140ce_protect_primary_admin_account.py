"""protect primary admin account

Revision ID: e37e850140ce
Revises: c053449c5cc7
"""

from typing import Sequence, Union

from alembic import op


revision: str = "e37e850140ce"
down_revision: Union[str, Sequence[str], None] = "c053449c5cc7"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    bind = op.get_bind()
    dialect = bind.dialect.name

    if dialect == "sqlite":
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

        op.execute("""
            CREATE TRIGGER prevent_primary_admin_delete
            BEFORE DELETE ON users
            WHEN OLD.role = 'admin'
            BEGIN
                SELECT RAISE(
                    ABORT,
                    'primary_admin_cannot_be_deleted'
                );
            END;
        """)

    elif dialect == "postgresql":
        op.execute("""
            CREATE FUNCTION protect_primary_admin_identity_fn()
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
            BEFORE UPDATE OF id, role, status, username
            ON users
            FOR EACH ROW
            EXECUTE FUNCTION protect_primary_admin_identity_fn();
        """)

        op.execute("""
            CREATE FUNCTION prevent_primary_admin_delete_fn()
            RETURNS trigger
            LANGUAGE plpgsql
            AS $$
            BEGIN
                IF OLD.role = 'admin' THEN
                    RAISE EXCEPTION
                        'primary_admin_cannot_be_deleted';
                END IF;

                RETURN OLD;
            END;
            $$;
        """)

        op.execute("""
            CREATE TRIGGER prevent_primary_admin_delete
            BEFORE DELETE ON users
            FOR EACH ROW
            EXECUTE FUNCTION prevent_primary_admin_delete_fn();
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
            "DROP TRIGGER IF EXISTS prevent_primary_admin_delete"
        )
        op.execute(
            "DROP TRIGGER IF EXISTS protect_primary_admin_identity"
        )

    elif dialect == "postgresql":
        op.execute(
            "DROP TRIGGER IF EXISTS prevent_primary_admin_delete ON users"
        )
        op.execute(
            "DROP TRIGGER IF EXISTS protect_primary_admin_identity ON users"
        )
        op.execute(
            "DROP FUNCTION IF EXISTS prevent_primary_admin_delete_fn()"
        )
        op.execute(
            "DROP FUNCTION IF EXISTS protect_primary_admin_identity_fn()"
        )

    else:
        raise RuntimeError(
            f"Unsupported database dialect: {dialect}"
        )
