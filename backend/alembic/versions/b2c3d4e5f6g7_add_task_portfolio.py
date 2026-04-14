"""add task portfolio_id

Revision ID: b2c3d4e5f6g7
Revises: a1b2c3d4e5f6
Create Date: 2026-04-13 13:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'b2c3d4e5f6g7'
down_revision: Union[str, Sequence[str], None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('tasks', sa.Column('portfolio_id', sa.UUID(), nullable=True))
    op.create_foreign_key('fk_tasks_portfolio_id', 'tasks', 'portfolios', ['portfolio_id'], ['id'], ondelete='SET NULL')
    op.create_index(op.f('ix_tasks_portfolio_id'), 'tasks', ['portfolio_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_tasks_portfolio_id'), table_name='tasks')
    op.drop_constraint('fk_tasks_portfolio_id', 'tasks', type_='foreignkey')
    op.drop_column('tasks', 'portfolio_id')
