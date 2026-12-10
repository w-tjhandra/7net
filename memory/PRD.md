# PRD — Seven.net (PT ELESDELA WAHYU CYBERTECH)

## Original problem statement (ringkas dari permintaan pelanggan, lengkap ada di chat pertama)
Website ISP lengkap "Seven.net" bertema kota pesisir tropis neon yang orisinal: sunset sinematik, suasana open-world, dan malam metropolitan tanpa menyalin aset/franchise tertentu. Struktur seperti alphaid.id (Beranda, Paket, Coverage, Tentang, Kontak, form kontak). Satu scene 3D kontinu (Three.js/R3F) — scroll = sunset → malam neon. Loading screen, hero, showroom paket 3D, peta coverage drill-down + cek coverage + waiting list, HUD status jaringan, billboard Tentang, testimoni layar HP, kontak UI telepon + form misi, footer. Konten dinamis dari admin panel (paket, wilayah, testimoni, site_settings), keamanan data (UU PDP: enkripsi AES-256-GCM, hash HMAC, consent, retensi 12 bulan), anti-spam (honeypot + Turnstile + rate limit), RBAC owner/admin/cs, audit log append-only, export owner-only, SEO (meta, OG, sitemap, robots, /admin noindex), aksesibilitas & performa (fallback 2D, reduced motion). Motto: "Sat set. / Wat wet. / Das des. / Dengan Seven.net".

## User choices
- Database: MongoDB (PostgreSQL tidak tersedia di platform) + catatan migrasi (MIGRATION_POSTGRES.md)
- Login admin: Email + password (Emergent-managed Clerk); owner pertama: webadmin@seven.net (ADMIN_EMAIL)
- Turnstile: dipasang sekarang (preview memakai Cloudflare test keys sampai kunci asli dimasukkan)

## Architecture
- Backend FastAPI: core.py (db, AES-GCM key-rotation, HMAC, rate limit TTL, Turnstile verify, audit), public_routes.py (/api/public/*), admin_routes.py (/api/admin/*, generic CRUD), auth_roles.py (Clerk bearer + roles owner/admin/cs/pending), seed.py, scripts/rotate_encryption_key.py
- Mongo indexes incl. TTL (leads.purge_at, waiting_list.purge_at, rate_limits.expires_at)
- Frontend React: pages/Landing (SiteContext, components/landing/*), three/ (World, Street, City, Vehicles, Showroom), pages/admin/* (ResourceTable generic CRUD), Legal pages, AuthPage (Clerk)

## Implemented (2026-12-08)- Semua section landing + 3D world (sky shader, matahari klik lens flare, laut, pantai, palem instanced bergoyang, gedung instanced bercahaya, kincir ria, jalan + marka + lampu, traffic instanced, helikopter barrel roll, billboard motto klik, kabel fiber + partikel data, kembang api malam, bintang), kamera scroll + parallax mouse/gyro, toggle Auto/Siang/Senja/Malam, mode Foto, audio synthwave (default mute), cursor neon, easter egg Konami
- Fallback 2D (no WebGL / reduced-motion), quality low untuk mobile/lemah
- Admin panel lengkap + RBAC server-side + audit log + export CSV (anti formula injection)
- Testing iteration_1: backend 36/38 → bug XFF rate-limit & whitespace query diperbaiki; frontend flows lulus; fix Enterprise preselect, mobile padding/overflow

## Update 2026-12-09
- Admin menu "Profil Perusahaan": upload logo (PNG/JPG/WEBP ≤2MB, cek tipe file asli, disimpan di Mongo `assets`), nama brand, nama badan usaha, alamat, opsi panel terang; logo dipakai di navbar/loading/footer/admin; logo lama otomatis dihapus saat simpan
- 3D dirapikan: tiang lampu + lengan, kabel fiber menempel ke tiang & gedung hub, gedung tidak menabrak billboard, mobil rounded, dermaga kincir ria, matahari tanpa artefak
- Turnstile kunci asli aktif (hostname domain perlu didaftarkan di Cloudflare)
- Testing iteration_2: 30/31 lulus; validasi whitespace & keberadaan logo diperbaiki
- Peta coverage diperinci memakai batas geoBoundaries provinsi/kabupaten untuk wilayah tersedia; warna status tetap mengikuti data coverage yang tercatat.
- Scene jalan ditambah pejalan kaki, AP publik di tiang, dan efek koneksi radio; kabel fiber di tengah jalan dihapus, jalur samping tetap ada.


## Backlog
- P0: Kunci Turnstile asli + hostname domain produksi; upload logo resmi (saat ini placeholder SVG)
- P1: Isi kontak resmi (telepon, WhatsApp, email), URL NMS, kota/kecamatan nyata, harga final; model .glb kendaraan
- P2: Halaman Pusat Bantuan, CSP untuk frontend, notifikasi lead baru ke email/WA
- P2: Peta coverage — sinkronkan klik wilayah dengan drilldown, tambahkan pencarian/zoom yang nyaman di mobile, tampilkan sumber dan tahun data; detail kecamatan/jalur fiber hanya setelah data geografis aktual tersedia.
- P2: Perjalanan pengguna website — prioritaskan CTA cek coverage dan lihat paket, jelaskan harga/biaya/FUP/ketentuan promo, perjelas langkah pendaftaran, dan tampilkan informasi kepercayaan yang dapat diverifikasi.
- P2: Kualitas lintas website — optimalkan pengalaman mobile dan pemuatan scene 3D, sediakan reduced-motion, serta audit kontras, keyboard, label form, dan metadata SEO.

## Next tasks
- Ganti placeholder logo dengan file resmi
- Isi data wilayah & kontak dari admin
