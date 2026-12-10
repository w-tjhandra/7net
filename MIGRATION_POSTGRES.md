# Catatan migrasi ke PostgreSQL (SQLAlchemy 2.0 async + Alembic)

Aplikasi saat ini berjalan di MongoDB. Struktur koleksi sudah dibuat agar bisa dipetakan 1:1 ke tabel:

| Koleksi MongoDB | Tabel PostgreSQL | Catatan |
|---|---|---|
| provinces | provinces | `status` → ENUM(aktif, segera); UNIQUE(name) |
| regencies | regencies | FK province_id ON DELETE RESTRICT; UNIQUE(province_id, name); INDEX(province_id) |
| districts | districts | FK regency_id; ENUM(aktif, ftth, segera); INDEX(regency_id) |
| packages (field `features` array) | packages + package_features | features → baris package_features (FK ON DELETE CASCADE, sort_order = index array) |
| testimonials | testimonials | |
| leads | leads | `*_enc` → BYTEA/TEXT; INDEX(phone_hash, created_at), INDEX(status, created_at); `purge_at` → job terjadwal `DELETE ... WHERE purge_at < now()` |
| waiting_list | waiting_list | FK province_id, district_id NULL |
| admins | admins | `user_id` = id Clerk; role ENUM(owner, admin, cs, pending) |
| audit_logs | audit_logs | `diff` → JSONB; REVOKE UPDATE, DELETE dari user aplikasi + trigger penolak UPDATE/DELETE |
| rate_limits | rate_limits | atau Redis; job pembersihan `expires_at` |
| site_settings | site_settings | key PK, value JSONB |

Langkah:
1. Buat model SQLAlchemy 2.0 (`Mapped[...]`, UUID PK, `DateTime(timezone=True)`), `alembic init -t async migrations`, `alembic revision --autogenerate`.
2. Buat dua user DB: `migrator` (DDL) dan `app_user` (hanya SELECT/INSERT/UPDATE/DELETE); `REVOKE UPDATE, DELETE ON audit_logs FROM app_user`.
3. Skrip ETL: baca tiap koleksi Mongo → insert via ORM (nilai terenkripsi disalin apa adanya; kunci enkripsi sama).
4. Ganti akses `db.<koleksi>` di `public_routes.py` / `admin_routes.py` dengan session ORM; validasi Pydantic tetap sama.
5. Wajibkan TLS (`sslmode=require`) dan jangan buka port DB ke publik; backup harian terenkripsi + uji restore.
