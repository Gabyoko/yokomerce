"""
Prepara la base de las pruebas en navegador (Playwright, frontend/tests/e2e): la crea si no existe,
aplica las migraciones, carga las tres tiendas de prueba (seed.py) y hace que cada dueño de prueba
entre con su cuenta de Supabase.

    DATABASE_URL=postgresql+psycopg://.../yokomerce_e2e \
    python -m uv run python e2e_prepare.py --owner dulcesdeana=<sub de Supabase> --owner ...

Lo ejecuta Playwright solo (tests/e2e/preparar.setup.ts). Por seguridad, se niega a trabajar con una
base cuyo nombre no termine en "_e2e": seed.py BORRA todo y no debe tocar la base de desarrollo.
"""

import argparse
import os
import sys

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

E2E_SUFFIX = "_e2e"


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[union-attr]
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument(
        "--owner", action="append", default=[], metavar="SLUG=SUB", help="Dueño de una tienda de prueba"
    )
    args = parser.parse_args()

    url = make_url(os.environ.get("DATABASE_URL", ""))
    if not url.database or not url.database.endswith(E2E_SUFFIX):
        sys.exit(f"DATABASE_URL debe apuntar a una base que termine en '{E2E_SUFFIX}' (es {url.database!r}).")

    # 1) Crear la base si no existe (desde la base "postgres" del mismo servidor)
    admin = create_engine(url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with admin.connect() as conn:
        if not conn.scalar(text("SELECT 1 FROM pg_database WHERE datname = :name"), {"name": url.database}):
            conn.execute(text(f'CREATE DATABASE "{url.database}"'))
    admin.dispose()

    # 2) Migraciones y datos de prueba (después de fijar DATABASE_URL: la configuración la lee al importarse)
    command.upgrade(Config("alembic.ini"), "head")
    from seed import seed

    seed()

    # 3) Cada tienda de prueba queda a nombre de su cuenta de Supabase
    from app.shared.db import get_engine

    with get_engine().begin() as conn:
        for pair in args.owner:
            slug, _, subject = pair.partition("=")
            updated = conn.execute(
                text(
                    "UPDATE users SET auth_subject = :subject "
                    "WHERE id = (SELECT owner_id FROM stores WHERE slug = :slug)"
                ),
                {"subject": subject, "slug": slug},
            ).rowcount
            if updated != 1:
                sys.exit(f"No existe la tienda de prueba {slug!r}.")
    print(f"Listo: {url.database} con las tiendas de prueba ({len(args.owner)} dueños con cuenta de Supabase).")


if __name__ == "__main__":
    main()
