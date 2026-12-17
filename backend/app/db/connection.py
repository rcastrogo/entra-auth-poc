import psycopg
from psycopg.rows import dict_row

from config import settings


def connect():
    if not settings.POSTGRES_PASSWORD:
        raise ValueError("Define POSTGRES_PASSWORD en el entorno o en .env")
    return psycopg.connect(
        host=settings.POSTGRES_HOST,
        port=settings.POSTGRES_PORT,
        dbname=settings.POSTGRES_DB,
        user=settings.POSTGRES_USER,
        password=settings.POSTGRES_PASSWORD,
        row_factory=dict_row,
        connect_timeout=10,
    )
