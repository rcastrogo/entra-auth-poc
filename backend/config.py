import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()


def _bool(name: str, default: bool) -> bool:
    valor = os.getenv(name, str(default)).strip().lower()
    return valor in {"1", "true", "yes", "si", "sí"}

@dataclass(frozen=True)
class Settings:
    # Base de datos
    POSTGRES_HOST: str = os.getenv("POSTGRES_HOST", "127.0.0.1")
    POSTGRES_PORT: int = int(os.getenv("POSTGRES_PORT", "5432"))
    POSTGRES_DB: str = os.getenv("POSTGRES_DB", "confluence")
    POSTGRES_USER: str = os.getenv("POSTGRES_USER", "confluence")
    POSTGRES_PASSWORD: str = os.getenv("POSTGRES_PASSWORD", "")

    # Sesión y CORS
    SESSION_JWT_SECRET: str = os.getenv("SESSION_JWT_SECRET", "")
    SESSION_TTL_SECONDS: int = int(os.getenv("SESSION_TTL_SECONDS", "3600"))
    CORS_ORIGINS: str = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://localhost:3000")

    # Entra ID
    ENTRA_CLIENT_ID: str = os.getenv("ENTRA_CLIENT_ID", "")
    ENTRA_ALLOWED_TENANTS: str = os.getenv("ENTRA_ALLOWED_TENANTS", "")

    # Google OAuth
    GOOGLE_CLIENT_ID: str = os.getenv("GOOGLE_CLIENT_ID", "")
    GOOGLE_ALLOWED_DOMAIN: str = os.getenv("GOOGLE_ALLOWED_DOMAIN", "")

    # JIT
    JIT_ENABLED: bool = _bool("JIT_ENABLED", True)
    JIT_DEFAULT_ROLE: str = os.getenv("JIT_DEFAULT_ROLE", "USER")

    @property
    def entra_enabled(self) -> bool:
        return bool(self.ENTRA_CLIENT_ID and self.ENTRA_ALLOWED_TENANTS)

    @property
    def google_enabled(self) -> bool:
        return bool(self.GOOGLE_CLIENT_ID)


settings = Settings()