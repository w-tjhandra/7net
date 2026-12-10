import base64
import hashlib
import hmac
import ipaddress
import os
import re
import time
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from dotenv import load_dotenv
from fastapi import Request
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ReturnDocument

load_dotenv(Path(__file__).parent / ".env")

client = AsyncIOMotorClient(os.environ["MONGO_URL"])
db = client[os.environ["DB_NAME"]]


def now() -> datetime:
    return datetime.now(timezone.utc)


def new_id() -> str:
    return str(uuid.uuid4())


# --- AES-256-GCM with key ids for rotation: ENCRYPTION_KEYS="v1:<b64>,v2:<b64>"
def _load_keys() -> dict:
    keys = {}
    for part in os.environ["ENCRYPTION_KEYS"].split(","):
        kid, raw = part.strip().split(":", 1)
        key = base64.b64decode(raw)
        if len(key) != 32:
            raise RuntimeError("Encryption keys must be 32 bytes")
        keys[kid] = key
    return keys


KEYS = _load_keys()
ACTIVE_KEY = os.environ["ENCRYPTION_ACTIVE_KEY"]
PEPPER = os.environ["HASH_PEPPER"].encode()


def encrypt(text):
    if not text:
        return None
    nonce = os.urandom(12)
    ct = AESGCM(KEYS[ACTIVE_KEY]).encrypt(nonce, text.encode(), ACTIVE_KEY.encode())
    return f"{ACTIVE_KEY}:{base64.b64encode(nonce + ct).decode()}"


def decrypt(token):
    if not token:
        return None
    kid, raw = token.split(":", 1)
    data = base64.b64decode(raw)
    return AESGCM(KEYS[kid]).decrypt(data[:12], data[12:], kid.encode()).decode()


def hmac_hash(value: str) -> str:
    return hmac.new(PEPPER, value.encode(), hashlib.sha256).hexdigest()


def client_ip(request: Request) -> str:
    # Right-most public hop was appended by our ingress; left entries are client-controlled.
    hops = [h.strip() for h in request.headers.get("x-forwarded-for", "").split(",") if h.strip()]
    for hop in reversed(hops):
        try:
            if not ipaddress.ip_address(hop).is_private:
                return hop
        except ValueError:
            continue
    return request.client.host if request.client else ""


def ip_hash(request: Request) -> str:
    return hmac_hash("ip:" + client_ip(request))


async def rate_limited(scope: str, ident: str, limit: int, window_s: int = 3600) -> bool:
    bucket = int(time.time() // window_s)
    doc = await db.rate_limits.find_one_and_update(
        {"key": f"{scope}:{ident}:{bucket}"},
        {"$inc": {"count": 1}, "$setOnInsert": {"expires_at": now() + timedelta(seconds=window_s)}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return doc["count"] > limit


async def verify_turnstile(token: str, ip: str) -> bool:
    secret = os.environ.get("TURNSTILE_SECRET_KEY")
    if not secret:
        return False
    try:
        async with httpx.AsyncClient(timeout=6.0) as c:
            r = await c.post(
                "https://challenges.cloudflare.com/turnstile/v0/siteverify",
                data={"secret": secret, "response": token, "remoteip": ip},
            )
            return bool(r.json().get("success"))
    except (httpx.HTTPError, ValueError):
        return False


_TAGS = re.compile(r"<[^>]*>")
_CTRL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def clean(value):
    if value is None:
        return None
    return _CTRL.sub("", _TAGS.sub("", value)).strip()


def normalize_phone(phone: str) -> str:
    p = re.sub(r"[\s\-()]", "", phone)
    if p.startswith("+62"):
        p = p[3:]
    elif p.startswith("62"):
        p = p[2:]
    elif p.startswith("0"):
        p = p[1:]
    return "+62" + p


async def audit(member: dict, action: str, table: str, record_id, diff, request: Request):
    await db.audit_logs.insert_one({
        "id": new_id(),
        "admin_id": member["user_id"],
        "admin_email": member.get("email"),
        "action": action,
        "table_name": table,
        "record_id": record_id,
        "diff": diff,
        "ip_hash": ip_hash(request),
        "created_at": now(),
    })
