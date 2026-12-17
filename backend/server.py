import uvicorn
from fastapi import FastAPI

from app.api.auth import router as auth_router
from app.api.users import router as users_router
from app.api.roles import router as roles_router
from app.api.admin import router as admin_router
from app.api.health import router as health_router
from app.api.middleware import configure_api

api = FastAPI(title="Aceleradores API", version="1.0.0")
configure_api(api)


@api.get("/health")
def health():
    return {"status": "ok"}


api.include_router(health_router)
api.include_router(auth_router)
api.include_router(users_router)
api.include_router(roles_router)
api.include_router(admin_router)


if __name__ == "__main__":
    uvicorn.run("server:api", host="127.0.0.1", port=8000, reload=True)
