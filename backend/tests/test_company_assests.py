# Company profile settings + logo asset upload/serve (iteration 2)
import io
import struct
import zlib

import pytest
import requests

from conftest import BASE_URL

ORIGINAL = {"brand_name": "Seven.net", "legal_name": "PT ELESDELA WAHYU CYBERTECH",
            "address": "Ruko Mutiara City Sidoarjo Kota, Unit/Blok RWU-20, Jl. Banjarbendo, Benda, Banjarbendo, "
                       "Kec. Sidoarjo, Kabupaten Sidoarjo, Jawa Timur", "logo_url": None, "logo_chip": True}


def make_png(w=4, h=4):
    raw = b"".join(b"\x00" + b"\xff\x00\x00\xff" * w for _ in range(h))
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


PNG = make_png()
JPEG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00" + b"\x00" * 50 + b"\xff\xd9"
WEBP = b"RIFF" + struct.pack("<I", 30) + b"WEBPVP8 " + b"\x00" * 22


@pytest.fixture(scope="module")
def created_assets(mdb):
    ids = []
    yield ids
    if ids:
        mdb.assets.delete_many({"id": {"$in": ids}})


@pytest.fixture(scope="module", autouse=True)
def restore_company(mdb):
    before = mdb.site_settings.find_one({"key": "company"}, {"_id": 0})
    yield
    mdb.site_settings.update_one({"key": "company"}, {"$set": {"value": ORIGINAL,
                                                               "is_placeholder": before.get("is_placeholder", True) if before else True}})


def up(client, name, data, ctype="image/png"):
    return client.req("post", "/api/admin/assets", files={"file": (name, io.BytesIO(data), ctype)})


class TestUpload:
    @pytest.mark.parametrize("name,data,ctype,expect", [("TEST_logo.png", PNG, "image/png", "image/png"),
                                                         ("TEST_logo.jpg", JPEG, "image/jpeg", "image/jpeg"),
                                                         ("TEST_logo.webp", WEBP, "image/webp", "image/webp")])
    def test_upload_and_serve(self, clients, created_assets, mdb, name, data, ctype, expect):
        r = up(clients["admin"], name, data, ctype)
        assert r.status_code == 200, r.text
        j = r.json()
        created_assets.append(j["id"])
        assert j["url"] == f"/api/public/assets/{j['id']}"
        g = requests.get(f"{BASE_URL}{j['url']}", timeout=20)
        assert g.status_code == 200
        assert g.headers["content-type"].startswith(expect)
        assert g.content == data
        log = mdb.audit_logs.find_one({"action": "upload", "record_id": j["id"], "table_name": "assets"})
        assert log is not None

    def test_owner_can_upload(self, clients, created_assets):
        r = up(clients["owner"], "TEST_o.png", PNG)
        assert r.status_code == 200
        created_assets.append(r.json()["id"])

    @pytest.mark.parametrize("name,data", [
        ("TEST_x.png", b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
        ("TEST_x.png", b"<html><script>alert(1)</script></html>"),
        ("TEST_x.png", b"hello world just text"),
        ("TEST_x.png", b""),
    ])
    def test_reject_non_image(self, clients, name, data):
        assert up(clients["admin"], name, data).status_code == 415

    def test_too_large(self, clients):
        big = PNG + b"\x00" * (2 * 1024 * 1024)
        assert up(clients["admin"], "TEST_big.png", big).status_code == 413

    def test_exact_2mb_ok(self, clients, created_assets):
        data = PNG + b"\x00" * (2 * 1024 * 1024 - len(PNG))
        r = up(clients["admin"], "TEST_2mb.png", data)
        assert r.status_code == 200
        created_assets.append(r.json()["id"])

    @pytest.mark.parametrize("role,code", [("cs", 403), ("pending", 403)])
    def test_rbac(self, clients, role, code):
        assert up(clients[role], "TEST_x.png", PNG).status_code == code

    def test_no_token(self):
        r = requests.post(f"{BASE_URL}/api/admin/assets", files={"file": ("x.png", io.BytesIO(PNG), "image/png")}, timeout=20)
        assert r.status_code == 401

    def test_unknown_asset_404(self):
        assert requests.get(f"{BASE_URL}/api/public/assets/00000000-0000-0000-0000-000000000000", timeout=20).status_code == 404


class TestCompanySetting:
    def test_save_and_public(self, clients, created_assets):
        r = up(clients["owner"], "TEST_logo.png", PNG)
        aid = r.json()["id"]
        created_assets.append(aid)
        val = {**ORIGINAL, "brand_name": "TEST_Brand", "legal_name": "PT TEST_Legal", "address": "TEST_Address 1",
               "logo_url": f"/api/public/assets/{aid}", "logo_chip": False}
        p = clients["admin"].req("put", "/api/admin/settings/company", json={"value": val})
        assert p.status_code == 200, p.text
        s = requests.get(f"{BASE_URL}/api/public/settings", timeout=20).json()
        assert s["company"] == val
        g = clients["owner"].req("get", "/api/admin/settings").json()
        assert next(x for x in g if x["key"] == "company")["value"] == val

    @pytest.mark.parametrize("logo", ["javascript:alert(1)", "https://evil.example.com/a.png",
                                      "/api/public/assets/../../x", "/api/public/assets/abc", 123])
    def test_bad_logo(self, clients, logo):
        r = clients["admin"].req("put", "/api/admin/settings/company", json={"value": {**ORIGINAL, "logo_url": logo}})
        assert r.status_code == 422

    @pytest.mark.parametrize("field,val", [("brand_name", ""), ("brand_name", "   "), ("legal_name", ""),
                                           ("address", "x" * 301), ("brand_name", None)])
    def test_bad_fields(self, clients, field, val):
        r = clients["admin"].req("put", "/api/admin/settings/company", json={"value": {**ORIGINAL, field: val}})
        assert r.status_code == 422, f"{field}={val!r} -> {r.status_code}"

    def test_extra_keys_dropped_and_html_cleaned(self, clients):
        r = clients["owner"].req("put", "/api/admin/settings/company",
                                 json={"value": {**ORIGINAL, "brand_name": "<b>TEST_X</b>", "evil": "1"}})
        assert r.status_code == 200
        c = requests.get(f"{BASE_URL}/api/public/settings", timeout=20).json()["company"]
        assert "evil" not in c
        assert "<" not in c["brand_name"]

    @pytest.mark.parametrize("role,method", [("cs", "get"), ("cs", "put"), ("pending", "get"), ("pending", "put")])
    def test_rbac(self, clients, role, method):
        kw = {"json": {"value": ORIGINAL}} if method == "put" else {}
        path = "/api/admin/settings/company" if method == "put" else "/api/admin/settings"
        assert clients[role].req(method, path, **kw).status_code == 403

    def test_restore(self, clients):
        r = clients["owner"].req("put", "/api/admin/settings/company", json={"value": ORIGINAL, "is_placeholder": True})
        assert r.status_code == 200
        assert requests.get(f"{BASE_URL}/api/public/settings", timeout=20).json()["company"] == ORIGINAL
