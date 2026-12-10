# Public API: settings, packages, coverage, testimonials, legal, leads, waiting-list
import hashlib
import hmac
import uuid

import pytest
import requests

from conftest import BASE_URL, BE_ENV

TOKEN = "XXXX.DUMMY.TOKEN.XXXX"


def lead_body(**over):
    b = {"name": "TEST_Lead", "phone": "081234567890", "email": "test_lead@example.com",
         "service_interest": "rumahan", "package_name": "Standard", "address": "TEST_Jl. Contoh 1",
         "message": "TEST_message", "consent": True, "turnstile_token": TOKEN}
    b.update(over)
    return b


def rand_phone():
    return "0812" + str(uuid.uuid4().int)[:8]


class TestPublicRead:
    def test_settings(self):
        r = requests.get(f"{BASE_URL}/api/public/settings")
        assert r.status_code == 200
        d = r.json()
        assert all(c.get("show") for c in d["claims"])
        assert "legal_privacy" not in d and "legal_terms" not in d
        assert d["privacy_version"] == "privacy-v1"
        assert d["hero"]["headline"] == "Internet Fiber Optik Sat Set."

    def test_packages(self):
        d = requests.get(f"{BASE_URL}/api/public/packages").json()
        names = [p["name"] for p in d]
        for n in ["Starter", "Standard", "Premium", "Business Lite", "Business Pro", "Enterprise"]:
            assert n in names
        assert all("id" not in p and "_id" not in p and "is_published" not in p for p in d)
        ent = [p for p in d if p["name"] == "Enterprise"][0]
        assert ent["price_idr"] is None

    def test_coverage_tree(self):
        d = requests.get(f"{BASE_URL}/api/public/coverage").json()
        jt = [p for p in d if p["name"] == "Jawa Timur"][0]
        sid = [r for r in jt["regencies"] if r["name"] == "Kabupaten Sidoarjo"][0]
        assert any(x["name"] == "Sidoarjo" for x in sid["districts"])

    def test_check_sido(self):
        d = requests.get(f"{BASE_URL}/api/public/coverage/check", params={"q": "sido"}).json()
        assert d["verdict"] == "tersedia" and d["results"]

    def test_check_palu(self):
        d = requests.get(f"{BASE_URL}/api/public/coverage/check", params={"q": "palu"}).json()
        assert d["verdict"] == "belum" and d["results"] == []

    def test_check_short(self):
        assert requests.get(f"{BASE_URL}/api/public/coverage/check", params={"q": "x"}).status_code == 422

    def test_check_whitespace_query(self):
        # "  " passes min_length but clean() strips to "" -> regex matches everything
        d = requests.get(f"{BASE_URL}/api/public/coverage/check", params={"q": "   "})
        assert d.status_code == 422 or d.json()["verdict"] == "belum", f"whitespace q returns {d.json()}"

    def test_testimonials(self):
        d = requests.get(f"{BASE_URL}/api/public/testimonials").json()
        assert len(d) >= 3 and all("id" not in t for t in d)

    @pytest.mark.parametrize("kind,ver", [("privacy", "privacy-v1"), ("terms", "terms-v1")])
    def test_legal(self, kind, ver):
        d = requests.get(f"{BASE_URL}/api/public/legal/{kind}").json()
        assert d["version"] == ver and len(d["text"]) > 50

    def test_legal_bad(self):
        assert requests.get(f"{BASE_URL}/api/public/legal/foo").status_code == 422


class TestLeads:
    def test_valid_lead_stored_encrypted(self, mdb, clear_rl):
        phone = rand_phone()
        r = requests.post(f"{BASE_URL}/api/public/leads", json=lead_body(phone=phone))
        assert r.status_code == 200, r.text
        assert r.json()["message"] == "Pesan berhasil dikirim! Tim kami akan segera menghubungi Anda."
        ph = hmac.new(BE_ENV["HASH_PEPPER"].encode(), ("+62" + phone[1:]).encode(), hashlib.sha256).hexdigest()
        doc = mdb.leads.find_one({"phone_hash": ph})
        assert doc, "lead not stored"
        try:
            for f in ("phone_enc", "email_enc", "address_enc"):
                assert doc[f].startswith("v1:"), f
            assert phone not in str(doc) and "test_lead@example.com" not in str(doc)
            assert doc["ip_hash"] and doc["consent_at"] and doc["consent_text_version"] == "privacy-v1"
            assert doc["package_name"] == "Standard" and doc["status"] == "baru"
        finally:
            mdb.leads.delete_one({"id": doc["id"]})

    def test_extra_field(self, clear_rl):
        assert requests.post(f"{BASE_URL}/api/public/leads", json=lead_body(foo="bar")).status_code == 422

    def test_invalid_phone(self, clear_rl):
        r = requests.post(f"{BASE_URL}/api/public/leads", json=lead_body(phone="12345"))
        assert r.status_code == 422 and "phone" in r.json()["fields"]

    def test_consent_false(self, clear_rl):
        assert requests.post(f"{BASE_URL}/api/public/leads", json=lead_body(consent=False)).status_code == 422

    def test_honeypot(self, mdb, clear_rl):
        phone = rand_phone()
        before = mdb.leads.count_documents({})
        r = requests.post(f"{BASE_URL}/api/public/leads", json=lead_body(phone=phone, website="http://spam"))
        assert r.status_code == 200 and r.json()["ok"] is True
        assert mdb.leads.count_documents({}) == before

    def test_rate_limit_same_phone(self, mdb, clear_rl):
        phone = rand_phone()
        codes = []
        for i in range(6):
            mdb.rate_limits.delete_many({"key": {"$regex": "^lead:ip:"}})  # isolate phone limit
            codes.append(requests.post(f"{BASE_URL}/api/public/leads", json=lead_body(phone=phone)).status_code)
        ph = hmac.new(BE_ENV["HASH_PEPPER"].encode(), ("+62" + phone[1:]).encode(), hashlib.sha256).hexdigest()
        mdb.leads.delete_many({"phone_hash": ph})
        assert codes[:5] == [200] * 5 and codes[5] == 429, codes

    def test_rate_limit_same_ip(self, mdb, clear_rl):
        phones = [rand_phone() for _ in range(6)]
        codes = [requests.post(f"{BASE_URL}/api/public/leads", json=lead_body(phone=p)).status_code for p in phones]
        for p in phones:
            ph = hmac.new(BE_ENV["HASH_PEPPER"].encode(), ("+62" + p[1:]).encode(), hashlib.sha256).hexdigest()
            mdb.leads.delete_many({"phone_hash": ph})
        assert codes[:5] == [200] * 5 and codes[5] == 429, codes

    def test_ip_rate_limit_spoofable_via_xff(self, mdb, clear_rl):
        # Different spoofed X-Forwarded-For per request -> should still be limited by real IP
        phones = [rand_phone() for _ in range(6)]
        codes = [requests.post(f"{BASE_URL}/api/public/leads", json=lead_body(phone=p),
                               headers={"X-Forwarded-For": f"10.9.8.{i}"}).status_code for i, p in enumerate(phones)]
        for p in phones:
            ph = hmac.new(BE_ENV["HASH_PEPPER"].encode(), ("+62" + p[1:]).encode(), hashlib.sha256).hexdigest()
            mdb.leads.delete_many({"phone_hash": ph})
        assert codes[5] == 429, f"IP rate limit bypassed with spoofed XFF: {codes}"


class TestWaitingList:
    def test_waiting_list_flow(self, mdb, clear_rl):
        cov = requests.get(f"{BASE_URL}/api/public/coverage").json()
        jt = [p for p in cov if p["name"] == "Jawa Timur"][0]
        st = [p for p in cov if p["name"] == "Sulawesi Tengah"][0]
        did = jt["regencies"][0]["districts"][0]["id"]
        base = {"name": "TEST_Wait", "phone": rand_phone(), "consent": True, "turnstile_token": TOKEN}
        r = requests.post(f"{BASE_URL}/api/public/waiting-list", json={**base, "province_id": st["id"]})
        assert r.status_code == 200 and r.json()["ok"], r.text
        r2 = requests.post(f"{BASE_URL}/api/public/waiting-list", json={**base, "province_id": jt["id"], "district_id": did})
        assert r2.status_code == 200, r2.text
        r3 = requests.post(f"{BASE_URL}/api/public/waiting-list", json={**base, "province_id": st["id"], "district_id": did})
        assert r3.status_code == 422
        r4 = requests.post(f"{BASE_URL}/api/public/waiting-list", json={**base, "province_id": "x" * 12})
        assert r4.status_code == 422
        n = mdb.waiting_list.count_documents({"name": "TEST_Wait"})
        docs = list(mdb.waiting_list.find({"name": "TEST_Wait"}))
        assert all(d["phone_enc"].startswith("v1:") for d in docs)
        mdb.waiting_list.delete_many({"id": {"$in": [d["id"] for d in docs]}})
        assert n == 2
