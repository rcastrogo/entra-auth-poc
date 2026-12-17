"""Operaciones de persistencia para los usuarios.

`password_hash` nunca se devuelve en las consultas normales: solo
`get_login_record` y `get_password_hash` lo exponen.
"""

from app.db.utils import scope

_SELECT = """
    SELECT u.id, u.username, u.email, u.display_name, u.must_change_password, u.is_active,
           u.last_login_at, u.created_at, u.updated_at,
           (u.password_hash IS NOT NULL) AS has_password,
           r.id AS role_id, r.code AS role_code, r.name AS role_name
    FROM users u JOIN roles r ON r.id = u.role_id
"""


def list_users(limit: int, offset: int, conn=None):
    with scope(conn) as c:
        return c.execute(f"{_SELECT} ORDER BY u.id LIMIT %s OFFSET %s", (limit, offset)).fetchall()


def count_users(conn=None) -> int:
    with scope(conn) as c:
        return c.execute("SELECT count(*) AS n FROM users").fetchone()["n"]


def get_user(user_id: int, conn=None):
    with scope(conn) as c:
        return c.execute(f"{_SELECT} WHERE u.id = %s", (user_id,)).fetchone()


def get_login_record(login: str, conn=None):
    """Busca por username o email (sin distinguir mayúsculas). Incluye el hash."""
    with scope(conn) as c:
        return c.execute(
            """SELECT id, password_hash, is_active FROM users
               WHERE lower(username) = lower(%s) OR lower(email) = lower(%s) LIMIT 1""",
            (login, login),
        ).fetchone()


def get_password_hash(user_id: int, conn=None) -> str | None:
    with scope(conn) as c:
        row = c.execute("SELECT password_hash FROM users WHERE id = %s", (user_id,)).fetchone()
        return row["password_hash"] if row else None


def value_in_use(values: list[str], exclude_id: int | None = None, conn=None) -> bool:
    """¿Alguno de los valores coincide con el username O el email de otro usuario?

    La comprobación es cruzada a propósito: un email no puede coincidir con el
    username de otra cuenta (y viceversa).
    """
    vals = [v.lower() for v in values]
    with scope(conn) as c:
        row = c.execute(
            """SELECT 1 FROM users
               WHERE (lower(username) = ANY(%s) OR lower(email) = ANY(%s))
                 AND (%s::bigint IS NULL OR id <> %s::bigint) LIMIT 1""",
            (vals, vals, exclude_id, exclude_id),
        ).fetchone()
        return row is not None


def count_active_admins(conn=None) -> int:
    with scope(conn) as c:
        return c.execute(
            """SELECT count(*) AS n FROM users u JOIN roles r ON r.id = u.role_id
               WHERE r.code = 'ADMIN' AND u.is_active""",
        ).fetchone()["n"]


def create_user(
    username: str,
    email: str,
    display_name: str | None,
    password_hash: str | None,
    must_change_password: bool,
    role_id: int,
    conn=None,
):
    with scope(conn) as c:
        new_id = c.execute(
            """INSERT INTO users (username, email, display_name, password_hash, must_change_password, role_id)
               VALUES (%s, %s, %s, %s, %s, %s) RETURNING id""",
            (username, email, display_name, password_hash, must_change_password, role_id),
        ).fetchone()["id"]
        return get_user(new_id, conn=c)


def update_user(user_id: int, changes: dict, conn=None):
    """`changes` solo admite claves de la lista blanca (email, display_name, role_id, is_active)."""
    allowed = {"email", "display_name", "role_id", "is_active"}
    cols = [k for k in changes if k in allowed]
    with scope(conn) as c:
        if cols:
            sets = ", ".join(f"{k} = %s" for k in cols)
            c.execute(f"UPDATE users SET {sets} WHERE id = %s", (*[changes[k] for k in cols], user_id))
        return get_user(user_id, conn=c)


def set_password(user_id: int, password_hash: str, must_change_password: bool, conn=None) -> None:
    with scope(conn) as c:
        c.execute(
            "UPDATE users SET password_hash = %s, must_change_password = %s WHERE id = %s",
            (password_hash, must_change_password, user_id),
        )


def touch_login(user_id: int, conn=None) -> None:
    with scope(conn) as c:
        c.execute("UPDATE users SET last_login_at = now() WHERE id = %s", (user_id,))


def delete_user(user_id: int, conn=None) -> bool:
    with scope(conn) as c:
        return c.execute("DELETE FROM users WHERE id = %s RETURNING id", (user_id,)).fetchone() is not None
