# Clerk test-user helpers: create +clerk_test users, sessions and fresh session tokens via Clerk Backend API
import os
import time
from pathlib import Path

import requests
from dotenv import dotenv_values

_ENV = dotenv_values(Path(__file__).resolve().parents[1] / ".env")
SECRET = _ENV.get("CLERK_SECRET_KEY")
API = "https://api.clerk.com/v1"
H = {"Authorization": f"Bearer {SECRET}", "User-Agent": "emergent-test-agent", "Content-Type": "application/json"}
PASSWORD = "TEST_Seven!Pass2026#x"


def get_or_create_user(email):
    r = requests.get(f"{API}/users", headers=H, params={"email_address": email}, timeout=20)
    r.raise_for_status()
    if r.json():
        return r.json()[0]["id"]
    r = requests.post(f"{API}/users", headers=H, timeout=20, json={
        "email_address": [email], "password": PASSWORD, "skip_password_checks": True})
    r.raise_for_status()
    return r.json()["id"]


def create_session(user_id):
    r = requests.post(f"{API}/sessions", headers=H, json={"user_id": user_id}, timeout=20)
    r.raise_for_status()
    return r.json()["id"]


class TokenSource:
    def __init__(self, session_id):
        self.sid = session_id
        self._tok, self._t = None, 0

    def token(self):
        if not self._tok or time.time() - self._t > 40:
            r = requests.post(f"{API}/sessions/{self.sid}/tokens", headers=H, json={}, timeout=20)
            r.raise_for_status()
            self._tok, self._t = r.json()["jwt"], time.time()
        return self._tok


def sign_in_ticket(user_id):
    r = requests.post(f"{API}/sign_in_tokens", headers=H, json={"user_id": user_id, "expires_in_seconds": 600}, timeout=20)
    r.raise_for_status()
    return r.json()["token"]


def delete_user(user_id):
    requests.delete(f"{API}/users/{user_id}", headers=H, timeout=20)
