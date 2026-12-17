"""Operaciones de persistencia para los roles."""

from app.db.utils import scope

_COLS = "id, code, name, description"


def list_roles(conn=None):
    with scope(conn) as c:
        return c.execute(f"SELECT {_COLS} FROM roles ORDER BY id").fetchall()


def get_role(role_id: int, conn=None):
    with scope(conn) as c:
        return c.execute(f"SELECT {_COLS} FROM roles WHERE id = %s", (role_id,)).fetchone()


def get_role_by_code(code: str, conn=None):
    with scope(conn) as c:
        return c.execute(f"SELECT {_COLS} FROM roles WHERE code = %s", (code,)).fetchone()


def create_role(code: str, name: str, description: str | None, conn=None):
    with scope(conn) as c:
        return c.execute(
            f"INSERT INTO roles (code, name, description) VALUES (%s, %s, %s) RETURNING {_COLS}",
            (code, name, description),
        ).fetchone()


def update_role(role_id: int, name: str | None, description: str | None, set_description: bool, conn=None):
    """`set_description` distingue 'no tocar' de 'poner a NULL'."""
    with scope(conn) as c:
        return c.execute(
            f"""UPDATE roles
                SET name = COALESCE(%s, name),
                    description = CASE WHEN %s THEN %s ELSE description END
                WHERE id = %s RETURNING {_COLS}""",
            (name, set_description, description, role_id),
        ).fetchone()


def delete_role(role_id: int, conn=None) -> bool:
    with scope(conn) as c:
        return c.execute("DELETE FROM roles WHERE id = %s RETURNING id", (role_id,)).fetchone() is not None


def count_users_with_role(role_id: int, conn=None) -> int:
    with scope(conn) as c:
        return c.execute("SELECT count(*) AS n FROM users WHERE role_id = %s", (role_id,)).fetchone()["n"]
