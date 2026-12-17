"""Configuración transversal de la API: CORS y formato de errores."""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import settings
from app.services.errors import AppError


def configure_api(api: FastAPI) -> None:

    allow_origins = [
        origin.strip()
        for origin in settings.CORS_ORIGINS.split(",")
        if origin.strip()
    ]

    api.add_middleware(
        CORSMiddleware,
        allow_origins=allow_origins,
        allow_methods=["*"],
        allow_headers=["*"],
        allow_credentials=False,
    )

    @api.exception_handler(AppError)
    async def app_error_handler(_: Request, exc: AppError):
        # {"detail": "mensaje", "code": "CODIGO"}: `detail` es string (como el POC) y `code` es estable.
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.message, "code": exc.code},
            headers=exc.headers,
        )
