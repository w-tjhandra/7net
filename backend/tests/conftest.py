import os
import sys
from pathlib import Path

import pytest
import requests
from dotenv import dotenv_values
from pymongo import MongoClient

sys.path.insert(0, str(Path(__file__).parent))
from clerk_helpers import TokenSource, create_session, get_or_create_user  # noqa: E402

FE_ENV = dotenv_values("/app/frontend/.env")
BASE_URL = (os.environ.get("REACT_APP_BACKEND_URL") or FE_ENV["REACT_APP_BACKEND_URL"]).rstrip("/")
BE_ENV = dotenv_values("/app/backend/.env")

ROLE_EMAILS = {
    "owner": "owner+clerk_test@example.com",
    "admin": "admin+clerk_test@example.com",
    "cs": "cs+clerk_test@example.com",
    "pending": "pending+clerk_test@example.com",
}


@pytest.fixture(scope="session")
def mdb():
    c = MongoClient(BE_ENV["MONGO_URL"])
    yield c[BE_ENV["DB_NAME"]]
    c.close()


@pytest.fixture(scope="session")
def base_url():
    return BASE_URL


@pytest.fixture(scope="session")
def role_users(mdb):
    """Create Clerk test users, assign roles in Mongo, return {role: (user_id, TokenSource)}."""
    out = {}
    for role, email in ROLE_EMAILS.items():
        uid = get_or_create_user(email)
        mdb.admins.update_one({"user_id": uid}, {"$set": {"user_id": uid, "role": role, "env": "preview",
                                                         "email": email, "is_active": True}}, upsert=True)
        out[role] = (uid, TokenSource(create_session(uid)))
    yield out
    # TEST admins rows removed at end (Clerk users kept for reuse by next agent)
    mdb.admins.delete_many({"user_id": {"$in": [v[0] for v in out.values()]}})


class Client:
    def __init__(self, ts):
        self.ts = ts

    def req(self, method, path, **kw):
        h = kw.pop("headers", {})
        h["Authorization"] = f"Bearer {self.ts.token()}"
        return requests.request(method, f"{BASE_URL}{path}", headers=h, timeout=30, **kw)


@pytest.fixture(scope="session")
def clients(role_users):
    return {r: Client(ts) for r, (_, ts) in role_users.items()}


@pytest.fixture
def clear_rl(mdb):
    mdb.rate_limits.delete_many({})
    yield
    mdb.rate_limits.delete_many({})
