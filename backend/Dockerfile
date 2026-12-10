# Imagen del backend para el hosting (Render, Railway, Fly.io...). Ver DESPLIEGUE.md en la raíz.
FROM python:3.13-slim

COPY --from=ghcr.io/astral-sh/uv:0.13.6 /uv /usr/local/bin/uv

ENV PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    PATH="/app/.venv/bin:$PATH"

WORKDIR /app

# Primero solo las dependencias (se reutilizan si no cambian), sin las de desarrollo (pytest, ruff)
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY . .
RUN uv sync --frozen --no-dev

# Nunca correr como root
RUN useradd --create-home yokomerce
USER yokomerce

# El hosting da el puerto en $PORT. Antes de arrancar se aplican las migraciones pendientes.
# Un solo proceso: el vencimiento de reservas y el límite por IP viven en él.
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
