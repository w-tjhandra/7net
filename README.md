# Seven.net — Website Statis ISP (PT ELESDELA WAHYU CYBERTECH)

Website statis React (CRACO + Tailwind CSS + Three.js via `@react-three/fiber`) yang siap deploy langsung ke **Vercel** tanpa backend atau database.

## Mengedit Konten Website
Seluruh konten (profil perusahaan, kontak/WhatsApp, hero, status jaringan, paket internet, peta coverage, testimoni, serta halaman Syarat & Ketentuan dan Kebijakan Privasi) terpusat di satu file:
- `frontend/src/data/siteData.js`

### Formulir Kontak & Waiting List (Statis)
- **Mode WhatsApp / Email (default)**: isi `contact.whatsapp` (format `628xxxxxxxxxx`) atau `contact.email` di `frontend/src/data/siteData.js`. Saat pengunjung mengirim formulir, pesan otomatis terformat dan diarahkan ke WhatsApp atau email.
- **Mode Endpoint Formulir (opsional)**: tambahkan environment variable `REACT_APP_FORM_ENDPOINT` (misalnya dari Formspree atau Web3Forms) di pengaturan proyek Vercel atau `frontend/.env`.

## Menjalankan Lokal
```bash
cd frontend
npm install
npm start
```

## Build Produksi (Statis)
```bash
cd frontend
npm run build
```
Hasil build statis tersedia di `frontend/build/`.

## Deploy ke Vercel
### Cara 1: Import Git Repository di Dashboard Vercel
1. Push repository ini ke GitHub / GitLab / Bitbucket.
2. Buka [vercel.com/new](https://vercel.com/new) dan import repository.
3. Klik **Deploy** — konfigurasi `vercel.json` di root sudah otomatis menjalankan build `frontend` dan menayangkan hasil statis `frontend/build` lengkap dengan SPA rewrites & security headers.

> Jika Anda mengatur **Root Directory** ke `frontend` di dashboard Vercel, file `frontend/vercel.json` juga sudah disiapkan dan langsung bekerja.

### Cara 2: Vercel CLI
```bash
npx vercel --prod
```

## Mengganti Aset 3D & Logo
- Logo default: `frontend/public/brand/sevennet-logo.png`
- Model 3D (`.glb`): `frontend/public/models/cc0/`
- Kendaraan showroom 3D: `frontend/src/three/Vehicles.jsx`
