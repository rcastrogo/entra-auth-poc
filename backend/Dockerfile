FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copiar configuración y aplicación
COPY config.py .
COPY server.py .
COPY app ./app

EXPOSE 8000
# server.py define la app FastAPI como "api"
CMD ["uvicorn", "server:api", "--host", "0.0.0.0", "--port", "8000"]
