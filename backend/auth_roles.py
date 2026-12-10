import os

import requests
from fastapi import Depends, HTTPException, Request
from pymongo import ReturnDocument
from starlette.concurrency import run_in_threadpool

from clerk_auth import require_user
from core import db, now

ROLES = ["owner", "admin", "cs", "pending"]
DEFAULT_ROLE = "pending"
RETIRED_ROLES: dict = {}
RANK = {r: len(ROLES) - i for i, r in enumerate(ROLES)}
ENV = "live" if os.environ.get("CLERK_PUBLISHABLE_KEY", "").startswith("pk_live_") else "preview"
IN_ENV = {"env": {"$in": [ENV, None]}}


def effective_role(role) -> str:
    role = RETIRED_ROLES.get(role, role)
    return role if role in ROLES else DEFAULT_ROLE


def _clerk_identity(user_id: str):
    owners = {e.strip().lower() for e in os.environ.get("ADMIN_EMAIL", "").split(",") if e.strip()}
    r = requests.get(f"https://api.clerk.com/v1/users/{user_id}", timeout=10,
                     headers={"Authorization": f"Bearer {os.environ['CLERK_SECRET_KEY']}", "User-Agent": "emergent-app"})
    r.raise_for_status()
    emails = r.json()["email_addresses"]
    verified = [e["email_address"].lower() for e in emails if (e.get("verification") or {}).get("status") == "verified"]
    email = verified[0] if verified else (emails[0]["email_address"].lower() if emails else "")
    return email, any(e in owners for e in verified)


async def current_member(request: Request, user: dict = Depends(require_user)) -> dict:
    # Bearer header only: cookies are never accepted for admin APIs (CSRF-safe).
    if not request.headers.get("authorization", "").lower().startswith("bearer "):
        raise HTTPException(401, "Not signed in")
    uid = user["user_id"]
    member = await db.admins.find_one({"user_id": uid}, {"_id": 0})
    if member is None or not member.get("role"):
        email, is_owner = await run_in_threadpool(_clerk_identity, uid)
        role = "owner" if is_owner else DEFAULT_ROLE
        await db.admins.update_one({"user_id": uid, "role": {"$in": [None, ""]}}, {"$set": {"role": role}})
        member = await db.admins.find_one_and_update(
            {"user_id": uid},
            {"$setOnInsert": {"user_id": uid, "role": role, "email": email, "is_active": True, "created_at": now()}},
            upsert=True, projection={"_id": 0}, return_document=ReturnDocument.AFTER)
    updates = {"last_login_at": now()}
    if member.get("env") != ENV:
        updates["env"] = ENV
    await db.admins.update_one({"user_id": uid}, {"$set": updates})
    return {**member, "env": ENV, "role": effective_role(member["role"])}


def require_role(*roles: str):
    async def check(member: dict = Depends(current_member)) -> dict:
        if member["role"] not in roles or not member.get("is_active", True):
            raise HTTPException(403, "Not allowed")
        return member
    return check


STAFF = ("owner", "admin", "cs")
CONTENT = ("owner", "admin")
OWNER = ("owner",)
