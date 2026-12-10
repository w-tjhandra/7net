from core import db, new_id, now

PRIVACY_TEXT = """KEBIJAKAN PRIVASI (DRAF, dapat diedit admin)

PT ELESDELA WAHYU CYBERTECH ("Seven.net") bertindak sebagai Pengendali Data Pribadi sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.

1. Data yang kami kumpulkan: nama, nomor telepon, email, alamat instalasi, dan pesan yang Anda kirim melalui formulir.
2. Tujuan: menghubungi Anda terkait permintaan layanan, survei lokasi, dan informasi berlangganan.
3. Keamanan: nomor telepon, email, dan alamat dienkripsi (AES-256-GCM). Alamat IP hanya disimpan dalam bentuk hash.
4. Retensi: data permintaan yang selesai/spam dihapus paling lambat 12 bulan setelah status ditutup.
5. Hak Anda: mengakses, memperbaiki, menghapus data, dan menarik persetujuan dengan menghubungi kontak resmi kami.
6. Kontak pengendali data: Ruko Mutiara City Sidoarjo Kota, Unit/Blok RWU-20, Jl. Banjarbendo, Benda, Banjarbendo, Kec. Sidoarjo, Kabupaten Sidoarjo, Jawa Timur."""

TERMS_TEXT = """SYARAT & KETENTUAN (DRAF, dapat diedit admin)

Layanan internet Seven.net diselenggarakan oleh PT ELESDELA WAHYU CYBERTECH.

1. Ketersediaan layanan bergantung pada hasil survei lokasi.
2. Harga, kecepatan, dan fitur paket dapat berubah sewaktu-waktu dan akan diinformasikan sebelumnya.
3. Pelanggan wajib menggunakan layanan sesuai hukum yang berlaku di Indonesia.
4. Ketentuan lengkap tercantum pada perjanjian berlangganan."""

SETTINGS = {
    "company": {"brand_name": "Seven.net", "legal_name": "PT ELESDELA WAHYU CYBERTECH",
                "address": "Ruko Mutiara City Sidoarjo Kota, Unit/Blok RWU-20, Jl. Banjarbendo, Benda, Banjarbendo, Kec. Sidoarjo, Kabupaten Sidoarjo, Jawa Timur",
                "logo_url": None, "logo_chip": True},
    "contact": {"phone": "[isi nomor telepon]", "whatsapp": "", "email": "[isi email resmi]",
                "address": "Ruko Mutiara City Sidoarjo Kota, Unit/Blok RWU-20, Jl. Banjarbendo, Benda, Banjarbendo, Kec. Sidoarjo, Kabupaten Sidoarjo, Jawa Timur",
                "hours": "Support 24/7"},
    "hero": {"headline": "Internet Fiber Optik Sat Set.",
             "subheadline": "Menjangkau Jawa Timur, segera hadir di Sulawesi Tengah."},
    "claims": [
        {"label": "Uptime", "value": "99", "suffix": "%", "show": False},
        {"label": "Wilayah Aktif", "value": "1", "suffix": " provinsi", "show": False},
        {"label": "Kecepatan s/d", "value": "1000", "suffix": " Mbps", "show": False},
        {"label": "Pelanggan", "value": "0", "suffix": "+", "show": False},
    ],
    "network_status": [
        {"label": "Backbone", "status": "online"},
        {"label": "Interkoneksi", "status": "online"},
        {"label": "Jaringan Fiber", "status": "online"},
        {"label": "Support 24/7", "status": "online"},
    ],
    "nms_url": "https://nms.example.com",
    "about": {
        "title": "Seven.net, jaringan anak kota",
        "body": "Seven.net adalah layanan internet Full Fiber Optik dari PT ELESDELA WAHYU CYBERTECH. Kami bangun jaringan dari Sidoarjo untuk Jawa Timur, biar kerja, sekolah, streaming, sampai mabar semuanya lancar jaya.",
        "vision": "Menghubungkan masyarakat dengan jaringan terdepan.",
        "points": ["Full Fiber Optik sampai rumah", "Dukungan teknis 24/7", "Ekspansi: Jawa Timur → Sulawesi Tengah"],
    },
    "loading_tips": [
        "Tips: restart router bukan solusi semua masalah.",
        "Tips: taruh router di tengah rumah, jangan di dalam lemari.",
        "Tips: kabel LAN masih juara buat mabar ranked.",
        "Tips: ganti password WiFi dari 12345678, serius.",
        "Tips: fiber optik itu cahaya, bukan sinyal ajaib.",
    ],
    "legal_privacy": {"version": "privacy-v1", "text": PRIVACY_TEXT},
    "legal_terms": {"version": "terms-v1", "text": TERMS_TEXT},
}

PACKAGES = [
    ("Starter", "rumahan", 30, 175000, False, "scooter", ["Unlimited tanpa FUP", "Router WiFi", "Cocok 2-4 perangkat"]),
    ("Standard", "rumahan", 50, 275000, True, "sport", ["Unlimited tanpa FUP", "Router WiFi dual band", "Cocok 5-8 perangkat", "Prioritas support"]),
    ("Premium", "rumahan", 100, 425000, False, "supercar", ["Unlimited tanpa FUP", "Router WiFi 6", "Cocok 10+ perangkat", "Prioritas support"]),
    ("Business Lite", "bisnis", 50, 650000, False, "sport", ["Dedicated support", "SLA bisnis", "IP publik (opsional)"]),
    ("Business Pro", "bisnis", 100, 1250000, True, "supercar", ["Dedicated support", "SLA bisnis", "IP publik", "Monitoring jaringan"]),
    ("Enterprise", "bisnis", 1000, None, False, "heli", ["Dedicated fiber", "Bandwidth simetris", "Account manager", "Solusi custom"]),
]

TESTIMONIALS = [
    ("Pelanggan Contoh 1", "Gamer", "Sidoarjo", "Ping stabil pas mabar, gak ada drama lag. (Testimoni contoh)"),
    ("Pelanggan Contoh 2", "Pemilik UMKM", "Sidoarjo", "Kasir online lancar, pelanggan bisa bayar QRIS tanpa nunggu. (Testimoni contoh)"),
    ("Pelanggan Contoh 3", "Pekerja Remote", "Jawa Timur", "Meeting video seharian aman jaya. (Testimoni contoh)"),
]


async def seed():
    for key, value in SETTINGS.items():
        await db.site_settings.update_one(
            {"key": key},
            {"$setOnInsert": {"key": key, "value": value, "is_placeholder": True, "updated_at": now()}},
            upsert=True,
        )
    if await db.provinces.count_documents({}) == 0:
        jatim, sulteng = new_id(), new_id()
        await db.provinces.insert_many([
            {"id": jatim, "name": "Jawa Timur", "status": "aktif", "sort_order": 1, "created_at": now()},
            {"id": sulteng, "name": "Sulawesi Tengah", "status": "segera", "sort_order": 2, "created_at": now()},
        ])
        reg = new_id()
        await db.regencies.insert_one({"id": reg, "province_id": jatim, "name": "Kabupaten Sidoarjo",
                                       "status": "aktif", "sort_order": 1, "is_placeholder": True, "created_at": now()})
        await db.districts.insert_one({"id": new_id(), "regency_id": reg, "name": "Sidoarjo", "status": "ftth",
                                       "is_published": True, "sort_order": 1, "is_placeholder": True, "created_at": now()})
    if await db.packages.count_documents({}) == 0:
        await db.packages.insert_many([
            {"id": new_id(), "name": n, "category": c, "speed_mbps": s, "price_idr": p, "is_popular": pop,
             "is_published": True, "sort_order": i, "vehicle": v, "tagline": "",
             "features": f, "is_placeholder": True, "created_at": now(), "updated_at": now()}
            for i, (n, c, s, p, pop, v, f) in enumerate(PACKAGES)
        ])
    if await db.testimonials.count_documents({}) == 0:
        await db.testimonials.insert_many([
            {"id": new_id(), "name": n, "role": r, "location": loc, "content": c, "is_published": True,
             "is_placeholder": True, "created_at": now()}
            for n, r, loc, c in TESTIMONIALS
        ])
