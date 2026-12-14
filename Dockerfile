# syntax=docker/dockerfile:1
FROM python:3.12-slim

COPY --from=ghcr.io/astral-sh/uv:0.13.13 /uv /uvx /bin/

WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    UV_PYTHON_DOWNLOADS=0 \
    UV_LINK_MODE=copy \
    OMP_NUM_THREADS=1 \
    OPENBLAS_NUM_THREADS=1 \
    MKL_NUM_THREADS=1

# Install only the locked runtime dependencies.
COPY pyproject.toml uv.lock ./
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --locked --no-dev --no-install-project

ENV PATH="/app/.venv/bin:${PATH}"

# Only application and inference files; never copy the entire repository.
COPY backend/ ./backend/
COPY src/ ./src/
COPY models/jalwatch_v1/ ./models/jalwatch_v1/

# Local snapshots are provided through a read-only bind mount.
RUN mkdir -p /app/data/processed/snapshots \
    && groupadd --system app \
    && useradd --system --gid app --home-dir /app --no-create-home app

USER app

EXPOSE 8000

# Readiness requires both model loading and a readable snapshot.
HEALTHCHECK --interval=30s --timeout=5s --start-period=45s --retries=3 \
  CMD ["python", "-c", "import json, os, urllib.request; url = 'http://127.0.0.1:' + os.getenv('PORT', '8000') + '/health'; assert json.load(urllib.request.urlopen(url, timeout=3))['data_ready'] is True"]

CMD ["sh", "-c", "exec python -m uvicorn backend.app.main:app --host 0.0.0.0 --port \"${PORT:-8000}\""]
