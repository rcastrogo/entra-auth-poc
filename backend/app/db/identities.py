"""Operaciones de persistencia para las identidades externas (Entra, etc.)."""

from app.db.utils import scope

_COLS = "id, user_id, provider, tenant_id, subject_id, email_snapshot, created_at, last_login_at"


def find_external(provider: str, tenant_id: str, subject_id: str, conn=None):
    with scope(conn) as c:
        return c.execute(
            f"""SELECT {_COLS} FROM user_identities
                WHERE provider = %s AND tenant_id = %s AND subject_id = %s""",
            (provider, tenant_id, subject_id),
        ).fetchone()


def list_for_user(user_id: int, conn=None):
    with scope(conn) as c:
        return c.execute(
            f"SELECT {_COLS} FROM user_identities WHERE user_id = %s ORDER BY id", (user_id,)
        ).fetchall()


def get_identity(identity_id: int, conn=None):
    with scope(conn) as c:
        return c.execute(f"SELECT {_COLS} FROM user_identities WHERE id = %s", (identity_id,)).fetchone()


def create_identity(
    user_id: int, provider: str, tenant_id: str, subject_id: str, email_snapshot: str | None, conn=None
):
    with scope(conn) as c:
        return c.execute(
            f"""INSERT INTO user_identities (user_id, provider, tenant_id, subject_id, email_snapshot)
                VALUES (%s, %s, %s, %s, %s) RETURNING {_COLS}""",
            (user_id, provider, tenant_id, subject_id, email_snapshot),
        ).fetchone()


def delete_identity(identity_id: int, conn=None) -> bool:
    with scope(conn) as c:
        return c.execute(
            "DELETE FROM user_identities WHERE id = %s RETURNING id", (identity_id,)
        ).fetchone() is not None


def touch_login(identity_id: int, conn=None) -> None:
    with scope(conn) as c:
        c.execute("UPDATE user_identities SET last_login_at = now() WHERE id = %s", (identity_id,))
