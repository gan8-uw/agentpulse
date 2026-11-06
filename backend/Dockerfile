# Railway builds this (railway.json builder DOCKERFILE).
# Data lives in Neon when DATABASE_URL is set, otherwise in memory.
FROM python:3.11-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
COPY db ./db
COPY scripts ./scripts
# --proxy-headers: trust Railway's X-Forwarded-Proto so generated URLs are https
CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips="*"
