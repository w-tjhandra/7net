import asyncio
import logging
import os
from contextlib import suppress

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pymongo import ASCENDING, DESCENDING, IndexModel
from starlette.middleware.cors import CORSMiddleware

from admin_routes import router as admin_router
from clerk_auth import clerk_router
from core import client, db
from public_routes import router as public_router
from seed import seed

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

INDEXES: dict[str, list[IndexModel]] = {
    "provinces": [IndexModel([("id", ASCENDING)], unique=True, name="id"),
                  IndexModel([("name", ASCENDING)], unique=True, name="name")],
    "regencies": [IndexModel([("id", ASCENDING)], unique=True, name="id"),
                  IndexModel([("province_id", ASCENDING), ("name", ASCENDING)], unique=True, name="province_name")],
    "districts": [IndexModel([("id", ASCENDING)], unique=True, name="id"),
                  IndexModel([("regency_id", ASCENDING), ("name", ASCENDING)], unique=True, name="regency_name")],
    "packages": [IndexModel([("id", ASCENDING)], unique=True, name="id"),
                 IndexModel([("category", ASCENDING), ("name", ASCENDING)], unique=True, name="category_name"),
                 IndexModel([("is_published", ASCENDING), ("sort_order", ASCENDING)], name="published_sort")],
    "testimonials": [IndexModel([("id", ASCENDING)], unique=True, name="id"),
                     IndexModel([("is_published", ASCENDING), ("created_at", DESCENDING)], name="published_created")],
    "leads": [IndexModel([("id", ASCENDING)], unique=True, name="id"),
              IndexModel([("phone_hash", ASCENDING), ("created_at", DESCENDING)], name="phone_created"),
              IndexModel([("status", ASCENDING), ("created_at", DESCENDING)], name="status_created"),
              IndexModel([("purge_at", ASCENDING)], expireAfterSeconds=0, name="retention_ttl")],
    "waiting_list": [IndexModel([("id", ASCENDING)], unique=True, name="id"),
                     IndexModel([("created_at", DESCENDING)], name="created"),
                     IndexModel([("purge_at", ASCENDING)], expireAfterSeconds=0, name="retention_ttl")],
    "admins": [IndexModel([("user_id", ASCENDING)], unique=True, name="user_id"),
               IndexModel([("email", ASCENDING)], name="email")],
    "rate_limits": [IndexModel([("key", ASCENDING)], unique=True, name="key"),
                    IndexModel([("expires_at", ASCENDING)], expireAfterSeconds=0, name="expire_ttl")],
    "audit_logs": [IndexModel([("created_at", DESCENDING)], name="created")],
    "site_settings": [IndexModel([("key", ASCENDING)], unique=True, name="key")],
    "assets": [IndexModel([("id", ASCENDING)], unique=True, name="id")],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    h = response.headers
    h["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    h["X-Frame-Options"] = "DENY"
    h["X-Content-Type-Options"] = "nosniff"
    h["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if not request.url.path.startswith("/api/__clerk"):
        h["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
    if request.url.path.startswith("/api/admin"):
        h["Cache-Control"] = "no-store"
        h["X-Robots-Tag"] = "noindex, nofollow"
    return response


@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    fields = sorted({str(e["loc"][-1]) for e in exc.errors() if e.get("loc")})
    return JSONResponse(status_code=422, content={"detail": "Data tidak valid", "fields": fields})


@app.exception_handler(Exception)
async def generic_handler(request: Request, exc: Exception):
    logger.error("Unhandled error on %s: %s", request.url.path, type(exc).__name__)
    return JSONResponse(status_code=500, content={"detail": "Terjadi kesalahan pada server"})


@app.get("/api/health")
async def health():
    return {"ok": True}


app.include_router(public_router)
app.include_router(admin_router)
app.include_router(clerk_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=False,
    allow_origins=[o.strip() for o in os.environ["ALLOWED_ORIGINS"].split(",") if o.strip()],
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.on_event("startup")
async def startup():
    app.state.index_task = asyncio.create_task(ensure_indexes())
    await seed()


@app.on_event("shutdown")
async def shutdown():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
