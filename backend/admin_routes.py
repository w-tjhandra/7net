import csv
import hashlib
import io
import re
import json
from urllib.parse import urlparse
from datetime import timedelta
from typing import Any, Literal, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, ConfigDict, Field
from pymongo.errors import DuplicateKeyError

from auth_roles import CONTENT, IN_ENV, OWNER, RANK, ROLES, STAFF, current_member, effective_role, require_role
from core import audit, clean, db, decrypt, new_id, now

router = APIRouter(prefix="/api/admin")


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class PackageIn(Strict):
    name: str = Field(min_length=1, max_length=60)
    category: Literal["rumahan", "bisnis"]
    speed_mbps: int = Field(ge=1, le=100000)
    price_idr: Optional[int] = Field(None, ge=0, le=1_000_000_000)
    is_popular: bool = False
    is_published: bool = True
    sort_order: int = Field(0, ge=0, le=10000)
    vehicle: Literal["scooter", "sport", "supercar", "heli"] = "sport"
    tagline: str = Field("", max_length=120)
    features: list[str] = Field(default_factory=list, max_length=12)
    is_placeholder: bool = False


class ProvinceIn(Strict):
    name: str = Field(min_length=2, max_length=80)
    status: Literal["aktif", "segera"]
    sort_order: int = Field(0, ge=0, le=10000)


class RegencyIn(ProvinceIn):
    province_id: str = Field(min_length=10, max_length=40)
    is_placeholder: bool = False


class DistrictIn(Strict):
    regency_id: str = Field(min_length=10, max_length=40)
    name: str = Field(min_length=2, max_length=80)
    status: Literal["aktif", "ftth", "segera"]
    is_published: bool = True
    sort_order: int = Field(0, ge=0, le=10000)
    is_placeholder: bool = False


class TestimonialIn(Strict):
    name: str = Field(min_length=2, max_length=80)
    role: str = Field("", max_length=80)
    location: str = Field("", max_length=80)
    content: str = Field(min_length=5, max_length=600)
    is_published: bool = True
    is_placeholder: bool = False


def _clean_model(body: BaseModel) -> dict:
    data = body.model_dump()
    for k, v in data.items():
        if isinstance(v, str):
            data[k] = clean(v)
        elif isinstance(v, list):
            data[k] = [clean(x)[:80] for x in v if isinstance(x, str) and clean(x)]
    return data


async def _check_parent(path: str, data: dict):
    if path == "regencies" and not await db.provinces.find_one({"id": data["province_id"]}):
        raise HTTPException(422, "Provinsi tidak ditemukan")
    if path == "districts" and not await db.regencies.find_one({"id": data["regency_id"]}):
        raise HTTPException(422, "Kota/Kabupaten tidak ditemukan")


CHILDREN = {"provinces": ("regencies", "province_id"), "regencies": ("districts", "regency_id")}
PARENT_FIELD = {"regencies": "province_id", "districts": "regency_id"}


def register_crud(path: str, model, sort):
    async def list_items(parent: Optional[str] = Query(None, max_length=40),
                         page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=100),
                         m=Depends(require_role(*CONTENT))):
        q = {PARENT_FIELD[path]: parent} if parent and path in PARENT_FIELD else {}
        total = await db[path].count_documents(q)
        items = await db[path].find(q, {"_id": 0}).sort(sort).skip((page - 1) * page_size).limit(page_size).to_list(page_size)
        return {"items": items, "total": total, "page": page, "page_size": page_size}

    async def create_item(body: model, request: Request, m=Depends(require_role(*CONTENT))):
        data = _clean_model(body)
        await _check_parent(path, data)
        doc = {"id": new_id(), **data, "created_at": now(), "updated_at": now()}
        try:
            await db[path].insert_one(doc)
        except DuplicateKeyError:
            raise HTTPException(409, "Nama sudah dipakai")
        await audit(m, "create", path, doc["id"], data, request)
        doc.pop("_id", None)
        return doc

    async def update_item(item_id: str, body: model, request: Request, m=Depends(require_role(*CONTENT))):
        data = _clean_model(body)
        await _check_parent(path, data)
        before = await db[path].find_one({"id": item_id}, {"_id": 0})
        if not before:
            raise HTTPException(404, "Tidak ditemukan")
        try:
            await db[path].update_one({"id": item_id}, {"$set": {**data, "updated_at": now()}})
        except DuplicateKeyError:
            raise HTTPException(409, "Nama sudah dipakai")
        diff = {k: {"from": before.get(k), "to": v} for k, v in data.items() if before.get(k) != v}
        await audit(m, "update", path, item_id, diff, request)
        return {**before, **data}

    async def delete_item(item_id: str, request: Request, m=Depends(require_role(*CONTENT))):
        if path in CHILDREN:
            child, field = CHILDREN[path]
            if await db[child].count_documents({field: item_id}):
                raise HTTPException(409, "Hapus dulu data turunannya")
        before = await db[path].find_one_and_delete({"id": item_id}, {"_id": 0})
        if not before:
            raise HTTPException(404, "Tidak ditemukan")
        await audit(m, "delete", path, item_id, {"deleted": {k: v for k, v in before.items() if k != "created_at"}}, request)
        return {"ok": True}

    router.add_api_route(f"/{path}", list_items, methods=["GET"], name=f"list_{path}")
    router.add_api_route(f"/{path}", create_item, methods=["POST"], name=f"create_{path}")
    router.add_api_route(f"/{path}/{{item_id}}", update_item, methods=["PUT"], name=f"update_{path}")
    router.add_api_route(f"/{path}/{{item_id}}", delete_item, methods=["DELETE"], name=f"delete_{path}")


register_crud("packages", PackageIn, [("category", 1), ("sort_order", 1)])
register_crud("provinces", ProvinceIn, [("sort_order", 1)])
register_crud("regencies", RegencyIn, [("sort_order", 1), ("name", 1)])
register_crud("districts", DistrictIn, [("sort_order", 1), ("name", 1)])
register_crud("testimonials", TestimonialIn, [("created_at", -1)])


@router.get("/me")
async def me(m=Depends(current_member)):
    return {"email": m.get("email"), "role": m["role"]}


@router.get("/stats")
async def stats(m=Depends(require_role(*STAFF))):
    by_status = {s: await db.leads.count_documents({"status": s, "deleted_at": None}) for s in ("baru", "dihubungi", "selesai", "spam")}
    return {"leads": by_status, "waiting_list": await db.waiting_list.count_documents({}),
            "packages": await db.packages.count_documents({}), "districts": await db.districts.count_documents({}),
            "testimonials": await db.testimonials.count_documents({})}


SETTING_KEYS = ["company", "contact", "hero", "claims", "network_status", "nms_url", "about", "loading_tips", "legal_privacy", "legal_terms"]


def _sniff_image(data: bytes):
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    return None


@router.post("/assets")
async def upload_asset(request: Request, file: UploadFile = File(...), m=Depends(require_role(*CONTENT))):
    data = await file.read(2 * 1024 * 1024 + 1)
    if len(data) > 2 * 1024 * 1024:
        raise HTTPException(413, "Ukuran maksimal 2 MB")
    content_type = _sniff_image(data)
    if not content_type:
        raise HTTPException(415, "Format harus PNG, JPG, atau WEBP")
    doc = {"id": new_id(), "purpose": "logo", "content_type": content_type, "data": data, "size": len(data),
           "sha256": hashlib.sha256(data).hexdigest(), "uploaded_by": m["user_id"], "created_at": now()}
    await db.assets.insert_one(doc)
    await audit(m, "upload", "assets", doc["id"], {"size": len(data), "type": content_type}, request)
    return {"id": doc["id"], "url": f"/api/public/assets/{doc['id']}"}


@router.get("/settings")
async def get_settings(m=Depends(require_role(*CONTENT))):
    return await db.site_settings.find({"key": {"$in": SETTING_KEYS}}, {"_id": 0}).to_list(50)


class SettingIn(Strict):
    value: Any
    is_placeholder: bool = False


@router.put("/settings/{key}")
async def put_setting(key: str, body: SettingIn, request: Request, m=Depends(require_role(*CONTENT))):
    if key not in SETTING_KEYS:
        raise HTTPException(404, "Tidak ditemukan")
    if len(json.dumps(body.value)) > 30000:
        raise HTTPException(422, "Nilai terlalu besar")
    if key == "nms_url":
        if body.value is not None and not isinstance(body.value, str):
            raise HTTPException(422, "URL NMS tidak valid")
        if body.value:
            parsed = urlparse(body.value)
            if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
                raise HTTPException(422, "URL NMS harus menggunakan HTTPS")
            body.value = body.value.strip()
    if key == "company":
        v = body.value if isinstance(body.value, dict) else {}
        logo = v.get("logo_url")
        if logo is not None and not (isinstance(logo, str) and re.fullmatch(r"/api/public/assets/[0-9a-f-]{36}", logo)):
            raise HTTPException(422, "Logo tidak valid")
        v = {k: (clean(x) if isinstance(x, str) else x) for k, x in v.items()}
        if not all(isinstance(v.get(k), str) and 1 <= len(v[k]) <= 300 for k in ("brand_name", "legal_name", "address")):
            raise HTTPException(422, "Nama dan alamat wajib diisi (maks 300 karakter)")
        if logo and not await db.assets.find_one({"id": logo.rsplit("/", 1)[-1]}, {"_id": 0, "id": 1}):
            raise HTTPException(422, "Logo tidak ditemukan, upload ulang")
        body.value = {"brand_name": v["brand_name"], "legal_name": v["legal_name"],
                      "address": v["address"], "logo_url": logo, "logo_chip": bool(v.get("logo_chip", True))}
    before = await db.site_settings.find_one({"key": key}, {"_id": 0})
    await db.site_settings.update_one({"key": key}, {"$set": {"value": body.value, "is_placeholder": body.is_placeholder,
                                                             "updated_at": now()}}, upsert=True)
    await audit(m, "update", "site_settings", key, {"from": before.get("value") if before else None, "to": body.value}, request)
    if key == "company":
        keep = (body.value.get("logo_url") or "").rsplit("/", 1)[-1]
        removed = await db.assets.delete_many({"purpose": "logo", "id": {"$ne": keep}})
        if removed.deleted_count:
            await audit(m, "delete_unused", "assets", None, {"count": removed.deleted_count}, request)
    return {"ok": True}


def _lead_out(d):
    return {"id": d["id"], "name": d["name"], "phone": decrypt(d.get("phone_enc")), "email": decrypt(d.get("email_enc")),
            "address": decrypt(d.get("address_enc")), "service_interest": d["service_interest"],
            "package_name": d.get("package_name"), "message": d.get("message", ""), "status": d["status"],
            "notes": d.get("notes", ""), "assigned_to": d.get("assigned_to"), "consent_at": d.get("consent_at"),
            "consent_text_version": d.get("consent_text_version"), "created_at": d["created_at"]}


@router.get("/leads")
async def list_leads(status: Optional[Literal["baru", "dihubungi", "selesai", "spam"]] = None,
                     page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=100),
                     m=Depends(require_role(*STAFF))):
    q = {"deleted_at": None, **({"status": status} if status else {})}
    total = await db.leads.count_documents(q)
    docs = await db.leads.find(q, {"_id": 0}).sort("created_at", -1).skip((page - 1) * page_size).limit(page_size).to_list(page_size)
    return {"items": [_lead_out(d) for d in docs], "total": total, "page": page, "page_size": page_size}


class LeadPatch(Strict):
    status: Optional[Literal["baru", "dihubungi", "selesai", "spam"]] = None
    notes: Optional[str] = Field(None, max_length=1000)
    assigned_to: Optional[str] = Field(None, max_length=60)


@router.patch("/leads/{lead_id}")
async def patch_lead(lead_id: str, body: LeadPatch, request: Request, m=Depends(require_role(*STAFF))):
    lead = await db.leads.find_one({"id": lead_id, "deleted_at": None}, {"_id": 0})
    if not lead:
        raise HTTPException(404, "Tidak ditemukan")
    changes = body.model_dump(exclude_unset=True)
    if "assigned_to" in changes:
        if m["role"] not in CONTENT:
            raise HTTPException(403, "Not allowed")
        if changes["assigned_to"] and not await db.admins.find_one(
                {"user_id": changes["assigned_to"], "role": {"$in": list(STAFF)}, "is_active": {"$ne": False}, **IN_ENV}):
            raise HTTPException(422, "Admin tidak valid")
    if "notes" in changes and changes["notes"] is not None:
        changes["notes"] = clean(changes["notes"])
    update = {"$set": {**changes, "updated_at": now()}}
    if changes.get("status") in ("selesai", "spam"):
        update["$set"]["purge_at"] = now() + timedelta(days=365)
    elif changes.get("status"):
        update["$unset"] = {"purge_at": ""}
    await db.leads.update_one({"id": lead_id}, update)
    await audit(m, "update", "leads", lead_id, {k: {"from": lead.get(k), "to": v} for k, v in changes.items()}, request)
    return {"ok": True}


@router.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, request: Request, m=Depends(require_role(*CONTENT))):
    res = await db.leads.update_one({"id": lead_id, "deleted_at": None},
                                    {"$set": {"deleted_at": now(), "purge_at": now() + timedelta(days=30)}})
    if not res.matched_count:
        raise HTTPException(404, "Tidak ditemukan")
    await audit(m, "soft_delete", "leads", lead_id, None, request)
    return {"ok": True}


@router.get("/waiting-list")
async def waiting_list(page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=100), m=Depends(require_role(*STAFF))):
    total = await db.waiting_list.count_documents({})
    docs = await db.waiting_list.find({}, {"_id": 0}).sort("created_at", -1).skip((page - 1) * page_size).limit(page_size).to_list(page_size)
    names = {p["id"]: p["name"] for p in await db.provinces.find({}, {"_id": 0, "id": 1, "name": 1}).to_list(100)}
    dids = [d["district_id"] for d in docs if d.get("district_id")]
    dnames = {d["id"]: d["name"] for d in await db.districts.find({"id": {"$in": dids}}, {"_id": 0, "id": 1, "name": 1}).to_list(100)}
    items = [{"id": d["id"], "name": d["name"], "phone": decrypt(d.get("phone_enc")), "email": decrypt(d.get("email_enc")),
              "province": names.get(d["province_id"], "-"), "district": dnames.get(d.get("district_id"), "-"),
              "created_at": d["created_at"]} for d in docs]
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/staff")
async def staff_options(m=Depends(require_role(*STAFF))):
    people = await db.admins.find({**IN_ENV, "role": {"$in": list(STAFF)}}, {"_id": 0, "user_id": 1, "email": 1}).to_list(200)
    return people


@router.get("/users")
async def list_users(owner=Depends(require_role(*OWNER))):
    people = await db.admins.find(IN_ENV, {"_id": 0}).sort("created_at", 1).to_list(500)
    return {"roles": [r for r in ROLES if RANK[r] <= RANK[owner["role"]]],
            "users": [{**p, "role": effective_role(p.get("role"))} for p in people]}


class RoleIn(Strict):
    role: str = Field(max_length=20)


@router.patch("/users/{user_id}/role")
async def set_role(user_id: str, body: RoleIn, request: Request, owner=Depends(require_role(*OWNER))):
    if body.role not in ROLES or RANK[body.role] > RANK[owner["role"]]:
        raise HTTPException(403, "Not allowed")
    target = await db.admins.find_one({"user_id": user_id, **IN_ENV}, {"_id": 0})
    if target is None:
        raise HTTPException(404, "Tidak ditemukan")
    if (effective_role(target.get("role")) == "owner" and body.role != "owner"
            and await db.admins.count_documents({"role": "owner", **IN_ENV}) <= 1):
        raise HTTPException(409, "Minimal harus ada satu owner")
    await db.admins.update_one({"user_id": user_id}, {"$set": {"role": body.role}})
    await audit(owner, "role_change", "admins", user_id, {"from": target.get("role"), "to": body.role}, request)
    return {"user_id": user_id, "role": body.role}


@router.get("/audit-logs")
async def audit_logs(page: int = Query(1, ge=1), page_size: int = Query(50, ge=1, le=100), owner=Depends(require_role(*OWNER))):
    total = await db.audit_logs.count_documents({})
    items = await db.audit_logs.find({}, {"_id": 0}).sort("created_at", -1).skip((page - 1) * page_size).limit(page_size).to_list(page_size)
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/export/leads.csv")
async def export_leads(request: Request, owner=Depends(require_role(*OWNER))):
    docs = await db.leads.find({"deleted_at": None}, {"_id": 0}).sort("created_at", -1).to_list(10000)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["tanggal", "nama", "telepon", "email", "alamat", "layanan", "paket", "status", "pesan"])
    def safe(v):
        v = "" if v is None else str(v)
        return "'" + v if v[:1] in ("=", "+", "-", "@", "\t", "\r") else v

    for d in map(_lead_out, docs):
        w.writerow([safe(x) for x in (d["created_at"].isoformat(), d["name"], d["phone"], d["email"], d["address"],
                                      d["service_interest"], d["package_name"], d["status"], d["message"])])
    await audit(owner, "export", "leads", None, {"rows": len(docs)}, request)
    return StreamingResponse(iter([buf.getvalue()]), media_type="text/csv",
                             headers={"Content-Disposition": "attachment; filename=leads.csv"})
