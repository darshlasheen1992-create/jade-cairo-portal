"""Add panel specifications, feeder breaker info, rated current, and outgoing breakers.

Revision ID: e5f6a7b8c9d0
Revises: d4e8f9a1b2c3
Create Date: 2026-12-06 06:45:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "e5f6a7b8c9d0"
down_revision: Union[str, Sequence[str], None] = "d4e8f9a1b2c3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("electrical_panels") as batch_op:
        batch_op.add_column(sa.Column("feeder_breaker_info", sa.String(128), nullable=True))
        batch_op.add_column(sa.Column("rated_current_a", sa.String(64), nullable=True))
        batch_op.add_column(sa.Column("outgoing_breakers", sa.JSON(), nullable=False, server_default="[]"))


def downgrade() -> None:
    with op.batch_alter_table("electrical_panels") as batch_op:
        batch_op.drop_column("outgoing_breakers")
        batch_op.drop_column("rated_current_a")
        batch_op.drop_column("feeder_breaker_info")
