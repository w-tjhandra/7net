# Admin API: auth (bearer-only), RBAC owner/admin/cs/pending, CRUD integrity, leads, users, audit, export
import uuid

import pytest
import requests

from conftest import BASE_URL

TOKEN = "XXXX.DUMMY.TOKEN.XXXX"


class TestAdminAuth:
    @pytest.mark.parametrize("path", ["/api/admin/me", "/api/admin/stats", "/api/admin/leads", "/api/admin/packages"])
    def test_no_token(self, path):
        assert requests.get(f"{BASE_URL}{path}").status_code == 401

    def test_bad_token(self):
        r = requests.get(f"{BASE_URL}/api/admin/stats", headers={"Authorization": "Bearer abc.def.ghi"})
        assert r.status_code == 401

    def test_cookie_only_rejected(self, role_users):
        tok = role_users["owner"][1].token()
        r = requests.get(f"{BASE_URL}/api/admin/stats", cookies={"__session": tok})
        assert r.status_code == 401

    def test_me(self, clients):
        for role, c in clients.items():
            d = c.req("GET", "/api/admin/me").json()
            assert d["role"] == role


class TestRBAC:
    def test_pending(self, clients):
        for p in ["/api/admin/stats", "/api/admin/leads", "/api/admin/packages", "/api/admin/users"]:
            assert clients["pending"].req("GET", p).status_code == 403, p

    def test_cs_matrix(self, clients):
        cs = clients["cs"]
        assert cs.req("GET", "/api/admin/stats").status_code == 200
        assert cs.req("GET", "/api/admin/leads").status_code == 200
        assert cs.req("GET", "/api/admin/waiting-list").status_code == 200
        for p in ["/api/admin/packages", "/api/admin/provinces", "/api/admin/settings", "/api/admin/users",
                  "/api/admin/audit-logs", "/api/admin/export/leads.csv"]:
            assert cs.req("GET", p).status_code == 403, p
        assert cs.req("POST", "/api/admin/packages", json={"name": "TEST_x", "category": "rumahan", "speed_mbps": 1}).status_code == 403

    def test_admin_matrix(self, clients):
        a = clients["admin"]
        for p in ["/api/admin/packages", "/api/admin/provinces", "/api/admin/regencies", "/api/admin/districts",
                  "/api/admin/testimonials", "/api/admin/settings", "/api/admin/leads"]:
            assert a.req("GET", p).status_code == 200, p
        for p in ["/api/admin/users", "/api/admin/audit-logs", "/api/admin/export/leads.csv"]:
            assert a.req("GET", p).status_code == 403, p

    def test_owner_matrix(self, clients):
        o = clients["owner"]
        for p in ["/api/admin/stats", "/api/admin/users", "/api/admin/audit-logs", "/api/admin/packages"]:
            assert o.req("GET", p).status_code == 200, p
        r = o.req("GET", "/api/admin/export/leads.csv")
        assert r.status_code == 200 and r.text.startswith("tanggal,nama,telepon")

    def test_page_size_limit(self, clients):
        assert clients["owner"].req("GET", "/api/admin/packages", params={"page_size": 101}).status_code == 422
        assert clients["owner"].req("GET", "/api/admin/leads", params={"page_size": 101}).status_code == 422


class TestContentCRUD:
    def test_package_crud_and_audit(self, clients):
        a, o = clients["admin"], clients["owner"]
        body = {"name": "TEST_Pkg", "category": "rumahan", "speed_mbps": 20, "price_idr": 100000, "is_published": False,
                "features": ["TEST_f"]}
        r = a.req("POST", "/api/admin/packages", json=body)
        assert r.status_code == 200, r.text
        pid = r.json()["id"]
        try:
            assert a.req("POST", "/api/admin/packages", json=body).status_code == 409
            assert a.req("POST", "/api/admin/packages", json={**body, "category": "bisnis"}).status_code == 200
            r = a.req("PUT", f"/api/admin/packages/{pid}", json={**body, "speed_mbps": 25})
            assert r.status_code == 200 and r.json()["speed_mbps"] == 25
            items = a.req("GET", "/api/admin/packages", params={"page_size": 100}).json()["items"]
            assert [i for i in items if i["id"] == pid][0]["speed_mbps"] == 25
            pub = requests.get(f"{BASE_URL}/api/public/packages").json()
            assert not any(p["name"] == "TEST_Pkg" for p in pub)  # unpublished hidden
            assert a.req("POST", "/api/admin/packages", json={**body, "name": "TEST_Extra", "foo": 1}).status_code == 422
            # duplicate name via update
            other = [i for i in a.req("GET", "/api/admin/packages", params={"page_size": 100}).json()["items"]
                     if i["name"] == "TEST_Pkg" and i["category"] == "bisnis"][0]
            assert a.req("PUT", f"/api/admin/packages/{other['id']}", json={**body, "category": "bisnis", "name": "Business Pro"}).status_code == 409
        finally:
            for i in a.req("GET", "/api/admin/packages", params={"page_size": 100}).json()["items"]:
                if i["name"] == "TEST_Pkg":
                    assert a.req("DELETE", f"/api/admin/packages/{i['id']}").status_code == 200
        assert a.req("DELETE", f"/api/admin/packages/{pid}").status_code == 404
        logs = o.req("GET", "/api/admin/audit-logs", params={"page_size": 100}).json()["items"]
        acts = {(l["action"], l["table_name"]) for l in logs if l["record_id"] == pid}
        assert ("create", "packages") in acts and ("update", "packages") in acts and ("delete", "packages") in acts

    def test_region_hierarchy(self, clients):
        a = clients["admin"]
        r = a.req("POST", "/api/admin/provinces", json={"name": "TEST_Prov", "status": "segera"})
        assert r.status_code == 200, r.text
        prov = r.json()["id"]
        reg = a.req("POST", "/api/admin/regencies", json={"name": "TEST_Reg", "status": "segera", "province_id": prov}).json()["id"]
        dist = a.req("POST", "/api/admin/districts", json={"name": "TEST_Dist", "status": "segera", "regency_id": reg}).json()["id"]
        assert a.req("POST", "/api/admin/regencies", json={"name": "TEST_R2", "status": "segera", "province_id": "y" * 20}).status_code == 422
        assert a.req("DELETE", f"/api/admin/provinces/{prov}").status_code == 409
        assert a.req("DELETE", f"/api/admin/regencies/{reg}").status_code == 409
        cov = requests.get(f"{BASE_URL}/api/public/coverage").json()
        assert any(p["id"] == prov for p in cov)
        assert a.req("DELETE", f"/api/admin/districts/{dist}").status_code == 200
        assert a.req("DELETE", f"/api/admin/regencies/{reg}").status_code == 200
        assert a.req("DELETE", f"/api/admin/provinces/{prov}").status_code == 200

    def test_testimonial_crud(self, clients):
        a = clients["admin"]
        r = a.req("POST", "/api/admin/testimonials", json={"name": "TEST_Testi", "content": "TEST content ok"})
        tid = r.json()["id"]
        assert any(t["name"] == "TEST_Testi" for t in requests.get(f"{BASE_URL}/api/public/testimonials").json())
        assert a.req("DELETE", f"/api/admin/testimonials/{tid}").status_code == 200

    def test_settings_roundtrip(self, clients):
        a = clients["admin"]
        s = {x["key"]: x for x in a.req("GET", "/api/admin/settings").json()}
        orig = s["loading_tips"]
        new = orig["value"] + ["TEST_tip"]
        assert a.req("PUT", "/api/admin/settings/loading_tips", json={"value": new, "is_placeholder": orig.get("is_placeholder", True)}).status_code == 200
        assert "TEST_tip" in requests.get(f"{BASE_URL}/api/public/settings").json()["loading_tips"]
        assert a.req("PUT", "/api/admin/settings/loading_tips", json={"value": orig["value"], "is_placeholder": orig.get("is_placeholder", True)}).status_code == 200
        assert a.req("PUT", "/api/admin/settings/bogus", json={"value": 1}).status_code == 404


class TestLeadsAdmin:
    def test_lead_management(self, clients, mdb, role_users):
        mdb.rate_limits.delete_many({})
        phone = "0813" + str(uuid.uuid4().int)[:8]
        r = requests.post(f"{BASE_URL}/api/public/leads", json={
            "name": "TEST_AdminLead", "phone": phone, "email": "test_al@example.com", "service_interest": "bisnis",
            "package_name": "Business Pro", "address": "TEST addr", "message": "hi", "consent": True, "turnstile_token": TOKEN})
        assert r.status_code == 200
        cs, o = clients["cs"], clients["owner"]
        items = cs.req("GET", "/api/admin/leads", params={"page_size": 100}).json()["items"]
        lead = [i for i in items if i["name"] == "TEST_AdminLead"][0]
        lid = lead["id"]
        try:
            assert lead["phone"].endswith(phone[1:]) and lead["email"] == "test_al@example.com" and lead["address"] == "TEST addr"
            assert cs.req("PATCH", f"/api/admin/leads/{lid}", json={"status": "dihubungi", "notes": "TEST note"}).status_code == 200
            assert cs.req("PATCH", f"/api/admin/leads/{lid}", json={"assigned_to": role_users["cs"][0]}).status_code == 403
            assert cs.req("DELETE", f"/api/admin/leads/{lid}").status_code == 403
            assert o.req("PATCH", f"/api/admin/leads/{lid}", json={"assigned_to": role_users["cs"][0]}).status_code == 200
            assert o.req("PATCH", f"/api/admin/leads/{lid}", json={"assigned_to": "user_nonexistent"}).status_code == 422
            got = [i for i in o.req("GET", "/api/admin/leads", params={"status": "dihubungi", "page_size": 100}).json()["items"] if i["id"] == lid][0]
            assert got["notes"] == "TEST note" and got["assigned_to"] == role_users["cs"][0]
            csv = o.req("GET", "/api/admin/export/leads.csv").text
            assert "TEST_AdminLead" in csv and "test_al@example.com" in csv
            logs = o.req("GET", "/api/admin/audit-logs", params={"page_size": 100}).json()["items"]
            assert any(l["record_id"] == lid and l["table_name"] == "leads" for l in logs)
            assert any(l["action"] == "export" for l in logs)
        finally:
            mdb.leads.delete_one({"id": lid})
            mdb.rate_limits.delete_many({})


class TestUsers:
    def test_role_management(self, clients, role_users, mdb):
        o = clients["owner"]
        d = o.req("GET", "/api/admin/users").json()
        assert d["roles"] == ["owner", "admin", "cs", "pending"]
        pend = role_users["pending"][0]
        r = o.req("PATCH", f"/api/admin/users/{pend}/role", json={"role": "cs"})
        assert r.status_code == 200 and clients["pending"].req("GET", "/api/admin/me").json()["role"] == "cs"
        assert o.req("PATCH", f"/api/admin/users/{pend}/role", json={"role": "pending"}).status_code == 200
        assert o.req("PATCH", f"/api/admin/users/{pend}/role", json={"role": "superuser"}).status_code == 403
        assert o.req("PATCH", "/api/admin/users/user_nope/role", json={"role": "cs"}).status_code == 404
        assert clients["admin"].req("PATCH", f"/api/admin/users/{pend}/role", json={"role": "cs"}).status_code == 403
        owners = mdb.admins.count_documents({"role": "owner"})
        r = o.req("PATCH", f"/api/admin/users/{role_users['owner'][0]}/role", json={"role": "admin"})
        if owners <= 1:
            assert r.status_code == 409
        else:
            pytest.skip(f"other owners exist ({owners}); last-owner check not reachable")
