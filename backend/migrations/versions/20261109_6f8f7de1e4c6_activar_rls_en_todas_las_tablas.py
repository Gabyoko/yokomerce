"""activar rls en todas las tablas

Revision ID: 6f8f7de1e4c6
Revises: 92bae5dbf355
Create Date: 2026-11-09 19:52:14.008874

"""

from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "6f8f7de1e4c6"
down_revision: str | Sequence[str] | None = "92bae5dbf355"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


# Supabase publica las tablas del esquema public en su API REST (con la clave publishable, que es pública).
# Con RLS activado y sin reglas, esa API no puede leer ni escribir nada. El back entra como dueño de las
# tablas, así que no le afecta. En PostgreSQL local (Docker) no cambia nada.
RLS_SQL = """
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I {action} row level security', t.tablename);
  end loop;
end $$;
"""


def upgrade() -> None:
    op.execute(RLS_SQL.format(action="enable"))


def downgrade() -> None:
    op.execute(RLS_SQL.format(action="disable"))
