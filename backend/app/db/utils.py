"""Utilidad para compartir una conexión/transacción entre varias operaciones."""

from contextlib import contextmanager

from app.db.connection import connect


@contextmanager
def scope(conn=None):
    """Si recibe `conn`, la reutiliza (el commit lo decide quien la abrió).
    Si no, abre una conexión propia que hace commit al salir (como en targets.py)."""
    if conn is not None:
        yield conn
    else:
        with connect() as own:
            yield own
