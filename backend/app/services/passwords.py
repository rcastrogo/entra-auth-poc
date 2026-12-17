"""Hash de contraseñas con scrypt (librería estándar, sin dependencias extra).

Formato: scrypt$N$r$p$salt_b64$hash_b64  (los parámetros viajan en el hash,
así se pueden endurecer en el futuro sin invalidar los existentes).
"""

import base64
import hashlib
import hmac
import os

_N, _R, _P = 2**15, 8, 3
_MAXMEM = 128 * 1024 * 1024
_MAX_N = 2**20

_dummy: str | None = None


def is_strong(password: str) -> bool:
    """Verifica si la contraseña cumple con los criterios de seguridad."""
    return len(password) >= 8

def hash_password(plain: str) -> str:
    salt = os.urandom(16)
    dk = hashlib.scrypt(plain.encode(), salt=salt, n=_N, r=_R, p=_P, maxmem=_MAXMEM, dklen=32)
    b64 = lambda b: base64.b64encode(b).decode()  # noqa: E731
    return f"scrypt${_N}${_R}${_P}${b64(salt)}${b64(dk)}"


def verify_password(plain: str, stored: str | None) -> bool:
    if not stored:
        return False
    try:
        scheme, n, r, p, salt_b64, hash_b64 = stored.split("$")
        n, r, p = int(n), int(r), int(p)
        if scheme != "scrypt" or n > _MAX_N:
            return False
        salt, expected = base64.b64decode(salt_b64), base64.b64decode(hash_b64)
        dk = hashlib.scrypt(plain.encode(), salt=salt, n=n, r=r, p=p, maxmem=_MAXMEM, dklen=len(expected))
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(dk, expected)


def dummy_verify(plain: str) -> None:
    """Consume el mismo tiempo que una verificación real (evita enumerar usuarios)."""
    global _dummy
    if _dummy is None:
        _dummy = hash_password("dummy-password-for-timing")
    verify_password(plain, _dummy)
