"""Add feeder_photo_table and earthing_pit_data to electrical_panels.

Revision ID: f6a7b8c9d0e1
Revises: e5f6a7b8c9d0
Create Date: 2026-12-06 17:50:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "f6a7b8c9d0e1"
down_revision: Union[str, Sequence[str], None] = "e5f6a7b8c9d0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("electrical_panels") as batch_op:
        batch_op.add_column(sa.Column("feeder_photo_table", sa.JSON(), nullable=False, server_default="[]"))
        batch_op.add_column(sa.Column("earthing_pit_data", sa.JSON(), nullable=False, server_default="{}"))


def downgrade() -> None:
    with op.batch_alter_table("electrical_panels") as batch_op:
        batch_op.drop_column("earthing_pit_data")
        batch_op.drop_column("feeder_photo_table")
