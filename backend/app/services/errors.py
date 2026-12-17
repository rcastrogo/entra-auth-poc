"""Errores de dominio (HTTPException).

Cuerpo de respuesta: {"detail": "mensaje legible", "code": "CODIGO_ESTABLE"}
`detail` es un string, como en el POC; `code` lo añade el handler de configure_api().
"""

from fastapi import HTTPException


class AppError(HTTPException):
    def __init__(self, status_code: int, code: str, message: str, headers: dict | None = None):
        super().__init__(status_code=status_code, detail=message, headers=headers)
        self.code = code
        self.message = message


class BadRequestError(AppError):
    def __init__(self, message: str, code: str = "BAD_REQUEST"):
        super().__init__(400, code, message)


class UnauthorizedError(AppError):
    def __init__(self, message: str, code: str = "UNAUTHORIZED"):
        super().__init__(401, code, message, headers={"WWW-Authenticate": "Bearer"})


class ForbiddenError(AppError):
    def __init__(self, message: str, code: str = "FORBIDDEN"):
        super().__init__(403, code, message)


class NotFoundError(AppError):
    def __init__(self, message: str, code: str = "NOT_FOUND"):
        super().__init__(404, code, message)


class ConflictError(AppError):
    def __init__(self, message: str, code: str = "CONFLICT"):
        super().__init__(409, code, message)

class PasswordTooWeakError(AppError):
    def __init__(self, message: str, code: str = "PASSWORD_TOO_WEAK"):
        super().__init__(400, code, message)