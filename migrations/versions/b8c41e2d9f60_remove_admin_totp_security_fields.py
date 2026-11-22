"""Remove canceled Admin TOTP security fields.

Revision ID: b8c41e2d9f60
Revises: 7fa765c513a4
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op


revision: str = "b8c41e2d9f60"
down_revision: Union[str, Sequence[str], None] = "7fa765c513a4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("admin_security_settings") as batch_op:
        batch_op.drop_constraint(
            "ck_admin_totp_last_step_nonnegative",
            type_="check",
        )
        batch_op.drop_constraint(
            "ck_admin_totp_enabled_has_secret",
            type_="check",
        )
        batch_op.drop_column("totp_last_accepted_step")
        batch_op.drop_column("totp_enabled_at")
        batch_op.drop_column("totp_secret_encrypted")


def downgrade() -> None:
    with op.batch_alter_table("admin_security_settings") as batch_op:
        batch_op.add_column(
            sa.Column("totp_secret_encrypted", sa.Text(), nullable=True)
        )
        batch_op.add_column(
            sa.Column(
                "totp_enabled_at",
                sa.DateTime(timezone=True),
                nullable=True,
            )
        )
        batch_op.add_column(
            sa.Column("totp_last_accepted_step", sa.Integer(), nullable=True)
        )
        batch_op.create_check_constraint(
            "ck_admin_totp_enabled_has_secret",
            "totp_enabled_at IS NULL OR totp_secret_encrypted IS NOT NULL",
        )
        batch_op.create_check_constraint(
            "ck_admin_totp_last_step_nonnegative",
            "totp_last_accepted_step IS NULL OR totp_last_accepted_step >= 0",
        )
