# Seven.net — Website ISP (PT ELESDELA WAHYU CYBERTECH)

React (CRA + Three.js via @react-three/fiber) · FastAPI · MongoDB.

## Setup
1. Start MongoDB lokal dari root repo: `docker compose -f compose.mongodb.yml up -d`.
   Data disimpan di Docker volume `seven_net_mongo_data`; port hanya tersedia di localhost.
2. Backend: `cp backend/.env.example backend/.env`, isi nilai yang diperlukan. Buat kunci:
   - `ENCRYPTION_KEYS=v1:$(python3 -c "import os,base64;print(base64.b64encode(os.urandom(32)).decode())")`
   - `HASH_PEPPER=$(python3 -c "import secrets;print(secrets.token_hex(32))")`
3. `pip install -r backend/requirements.txt` lalu `uvicorn server:app --port 8001` (dari folder backend).
4. Frontend: `cp frontend/.env.example frontend/.env`, lalu `yarn install && yarn start`.

## Migrasi / skema
MongoDB tanpa file migrasi: index (unique, compound, TTL) dibuat otomatis saat startup (`INDEXES` di `server.py`), dan seed idempotent (`seed.py`) hanya mengisi data jika koleksi masih kosong.
Retensi data: lead berstatus selesai/spam diberi `purge_at` (+12 bulan) dan dihapus otomatis oleh TTL index MongoDB; soft-delete lead dihapus permanen 30 hari kemudian; waiting list 12 bulan; `rate_limits` kedaluwarsa otomatis.

## Admin pertama (owner)
Login admin memakai Emergent-managed auth (Clerk). Isi `ADMIN_EMAIL` (pisahkan koma). Pemilik email tersebut mendaftar di `/sign-up` dengan email terverifikasi dan otomatis menjadi **owner**. Akun lain berstatus `pending` (tanpa akses) sampai owner memberi role `admin` atau `cs` di menu Kelola Admin. Tidak ada password default.

Untuk memvalidasi claim Clerk secara ketat, tambahkan `CLERK_JWT_ISSUER=https://<clerk-subdomain>.clerk.accounts.dev` serta opsional `CLERK_JWT_AUDIENCE`/`CLERK_JWT_AZP`.

## Rotasi kunci enkripsi
1. Tambahkan kunci baru: `ENCRYPTION_KEYS=v1:<lama>,v2:<baru>` dan set `ENCRYPTION_ACTIVE_KEY=v2`.
2. Restart backend (data baru memakai v2, data lama tetap terbaca dengan v1).
3. `python backend/scripts/rotate_encryption_key.py` untuk mengenkripsi ulang data lama.
4. Setelah selesai, hapus `v1` dari `ENCRYPTION_KEYS`.

## Keamanan (ringkas)
- Data pribadi (HP, email, alamat) dienkripsi AES-256-GCM; `phone_hash` & IP memakai HMAC-SHA256 + pepper.
- Endpoint publik: Pydantic `extra="forbid"`, honeypot, Cloudflare Turnstile, rate limit 5/jam per IP & per nomor HP, respons generik.
- Admin: token sesi via header `Authorization: Bearer` (tidak memakai cookie untuk API admin → aman dari CSRF), RBAC owner/admin/cs dicek di setiap endpoint, semua aksi tulis tercatat di `audit_logs` (tidak ada endpoint ubah/hapus log), export hanya owner & tercatat.
- Header HSTS, CSP (API), X-Frame-Options, nosniff, Referrer-Policy; error produksi tanpa stack trace; CORS dari `ALLOWED_ORIGINS`.
- Audit dependensi: `pip-audit -r backend/requirements.txt` dan `cd frontend && yarn audit`.

## Mengganti kendaraan 3D
Model low-poly ada di `frontend/src/three/Vehicles.jsx`. Untuk file `.glb`, taruh di `frontend/public/models/` dan muat dengan `useGLTF` dari drei (mendukung Draco).
