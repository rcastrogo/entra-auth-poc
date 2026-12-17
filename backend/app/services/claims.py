from dataclasses import dataclass


@dataclass(frozen=True)
class ExternalClaims:
    """Identidad ya verificada de un proveedor externo (Entra, Google...)."""

    provider: str    # 'entra' | 'google'  (valor que se guarda en user_identities.provider)
    tenant_id: str   # Entra: tid · Google: ''
    subject_id: str  # Entra: oid · Google: sub
    email: str | None
    name: str | None
