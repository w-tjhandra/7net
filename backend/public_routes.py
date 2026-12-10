import re
from datetime import timedelta
from typing import Literal, Optional

from fastapi import APIRouter, HTTPException, Path, Query, Request, Response
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from core import (clean, client_ip, db, encrypt, hmac_hash, ip_hash, new_id, normalize_phone, now,
                  rate_limited, verify_turnstile)

router = APIRouter(prefix="/api/public")

PUBLIC_SETTINGS = ["company", "contact", "hero", "claims", "network_status", "nms_url", "about", "loading_tips"]
PHONE_RE = r"^(\+62|62|0)8[1-9][0-9]{6,11}$"
GENERIC_OK = {"ok": True, "message": "Pesan berhasil dikirim! Tim kami akan segera menghubungi Anda."}


async def _setting(key):
    doc = await db.site_settings.find_one({"key": key}, {"_id": 0, "value": 1})
    return doc["value"] if doc else None


@router.get("/settings")
async def public_settings():
    docs = await db.site_settings.find({"key": {"$in": PUBLIC_SETTINGS}}, {"_id": 0, "key": 1, "value": 1}).to_list(50)
    out = {d["key"]: d["value"] for d in docs}
    out["claims"] = [c for c in out.get("claims", []) if c.get("show")]
    privacy = await _setting("legal_privacy")
    out["privacy_version"] = privacy["version"] if privacy else None
    return out


@router.get("/legal/{kind}")
async def legal(kind: Literal["privacy", "terms"]):
    value = await _setting(f"legal_{kind}")
    if not value:
        raise HTTPException(404, "Tidak ditemukan")
    return {"version": value["version"], "text": value["text"]}


@router.get("/assets/{asset_id}")
async def asset(asset_id: str = Path(..., min_length=10, max_length=40)):
    doc = await db.assets.find_one({"id": asset_id}, {"_id": 0, "data": 1, "content_type": 1})
    if not doc:
        raise HTTPException(404, "Tidak ditemukan")
    return Response(content=bytes(doc["data"]), media_type=doc["content_type"],
                    headers={"Cache-Control": "public, max-age=86400, immutable"})


@router.get("/packages")
async def packages():
    fields = {"_id": 0, "name": 1, "category": 1, "speed_mbps": 1, "price_idr": 1, "is_popular": 1,
              "features": 1, "vehicle": 1, "tagline": 1}
    return await db.packages.find({"is_published": True}, fields).sort("sort_order", 1).to_list(100)


@router.get("/coverage")
async def coverage():
    provinces = await db.provinces.find({}, {"_id": 0, "id": 1, "name": 1, "status": 1}).sort("sort_order", 1).to_list(100)
    regencies = await db.regencies.find({}, {"_id": 0, "id": 1, "province_id": 1, "name": 1, "status": 1}).sort("sort_order", 1).to_list(1000)
    districts = await db.districts.find({"is_published": True}, {"_id": 0, "id": 1, "regency_id": 1, "name": 1, "status": 1}).sort("sort_order", 1).to_list(5000)
    for r in regencies:
        r["districts"] = [{k: d[k] for k in ("id", "name", "status")} for d in districts if d["regency_id"] == r["id"]]
    for p in provinces:
        p["regencies"] = [{k: r[k] for k in ("id", "name", "status", "districts")} for r in regencies if r["province_id"] == p["id"]]
    return provinces


def _verdict(status):
    return "tersedia" if status in ("aktif", "ftth") else "segera"


@router.get("/coverage/check")
async def coverage_check(q: str = Query(..., min_length=2, max_length=60)):
    q = clean(q)
    if len(q) < 2:
        raise HTTPException(422, "Masukkan minimal 2 huruf")
    term = {"$regex": re.escape(q), "$options": "i"}
    results = []
    for d in await db.districts.find({"name": term, "is_published": True}, {"_id": 0}).limit(5).to_list(5):
        reg = await db.regencies.find_one({"id": d["regency_id"]}, {"_id": 0})
        prov = await db.provinces.find_one({"id": reg["province_id"]}, {"_id": 0}) if reg else None
        results.append({"name": f"Kec. {d['name']}", "parent": f"{reg['name'] if reg else ''}, {prov['name'] if prov else ''}",
                        "status": d["status"], "verdict": _verdict(d["status"]), "province_id": prov["id"] if prov else None,
                        "district_id": d["id"]})
    for r in await db.regencies.find({"name": term}, {"_id": 0}).limit(5).to_list(5):
        prov = await db.provinces.find_one({"id": r["province_id"]}, {"_id": 0})
        results.append({"name": r["name"], "parent": prov["name"] if prov else "", "status": r["status"],
                        "verdict": _verdict(r["status"]), "province_id": r["province_id"], "district_id": None})
    for p in await db.provinces.find({"name": term}, {"_id": 0}).limit(3).to_list(3):
        results.append({"name": p["name"], "parent": "Provinsi", "status": p["status"], "verdict": _verdict(p["status"]),
                        "province_id": p["id"], "district_id": None})
    overall = "belum"
    if any(r["verdict"] == "tersedia" for r in results):
        overall = "tersedia"
    elif results:
        overall = "segera"
    return {"verdict": overall, "results": results[:8]}


@router.get("/testimonials")
async def testimonials():
    fields = {"_id": 0, "name": 1, "role": 1, "location": 1, "content": 1}
    return await db.testimonials.find({"is_published": True}, fields).sort("created_at", -1).to_list(50)


class _Protected(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=9, max_length=20)
    consent: Literal[True]
    website: str = Field("", max_length=200)
    turnstile_token: str = Field(min_length=1, max_length=2048)

    @field_validator("phone")
    @classmethod
    def _phone(cls, v):
        v = re.sub(r"[\s\-()]", "", v)
        if not re.match(PHONE_RE, v):
            raise ValueError("Format nomor HP Indonesia tidak valid")
        return v


class LeadIn(_Protected):
    email: EmailStr = Field(max_length=254)
    service_interest: Literal["rumahan", "bisnis", "enterprise", "informasi"]
    package_name: Optional[str] = Field(None, max_length=60)
    address: str = Field("", max_length=300)
    message: str = Field("", max_length=1000)


class WaitingIn(_Protected):
    email: Optional[EmailStr] = Field(None, max_length=254)
    province_id: str = Field(min_length=10, max_length=40)
    district_id: Optional[str] = Field(None, max_length=40)


async def _guard(body: _Protected, request: Request, scope: str):
    phone = normalize_phone(body.phone)
    phash = hmac_hash(phone)
    iph = ip_hash(request)
    if await rate_limited(f"{scope}:ip", iph, 5) or await rate_limited(f"{scope}:phone", phash, 5):
        raise HTTPException(429, "Terlalu banyak permintaan. Coba lagi nanti.")
    if not await verify_turnstile(body.turnstile_token, client_ip(request)):
        raise HTTPException(400, "Verifikasi anti-spam gagal. Silakan coba lagi.")
    privacy = await _setting("legal_privacy")
    return phone, phash, iph, privacy["version"] if privacy else "unknown"


@router.post("/leads")
async def create_lead(body: LeadIn, request: Request):
    if body.website:
        return GENERIC_OK
    phone, phash, iph, version = await _guard(body, request, "lead")
    package_name = None
    if body.package_name and body.service_interest in ("rumahan", "bisnis"):
        pkg = await db.packages.find_one({"name": body.package_name, "category": body.service_interest, "is_published": True})
        package_name = pkg["name"] if pkg else None
    await db.leads.insert_one({
        "id": new_id(), "name": clean(body.name), "phone_enc": encrypt(phone), "email_enc": encrypt(str(body.email)),
        "address_enc": encrypt(clean(body.address)), "phone_hash": phash, "service_interest": body.service_interest,
        "package_name": package_name, "message": clean(body.message), "status": "baru", "notes": "",
        "consent_at": now(), "consent_text_version": version, "ip_hash": iph,
        "user_agent": (request.headers.get("user-agent") or "")[:200], "assigned_to": None,
        "created_at": now(), "updated_at": now(), "deleted_at": None,
    })
    return GENERIC_OK


@router.post("/waiting-list")
async def join_waiting_list(body: WaitingIn, request: Request):
    if body.website:
        return GENERIC_OK
    prov = await db.provinces.find_one({"id": body.province_id})
    if not prov:
        raise HTTPException(422, "Wilayah tidak valid")
    if body.district_id:
        d = await db.districts.find_one({"id": body.district_id})
        reg = await db.regencies.find_one({"id": d["regency_id"]}) if d else None
        if not reg or reg["province_id"] != body.province_id:
            raise HTTPException(422, "Wilayah tidak valid")
    phone, phash, iph, version = await _guard(body, request, "wait")
    await db.waiting_list.insert_one({
        "id": new_id(), "name": clean(body.name), "phone_enc": encrypt(phone),
        "email_enc": encrypt(str(body.email)) if body.email else None, "phone_hash": phash,
        "province_id": body.province_id, "district_id": body.district_id,
        "consent_at": now(), "consent_text_version": version, "ip_hash": iph,
        "created_at": now(), "purge_at": now() + timedelta(days=365),
    })
    return {"ok": True, "message": "Kamu sudah masuk waiting list! Kami kabari begitu jaringan sampai."}
