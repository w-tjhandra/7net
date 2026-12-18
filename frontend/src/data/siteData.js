// Konfigurasi data statis untuk seluruh website Seven.net.
// Edit file ini untuk memperbarui kontak, paket, jangkauan wilayah, testimoni, dan dokumen legal.

const RAW_CLAIMS = [
  { label: "Uptime", value: "99", suffix: "%", show: false },
  { label: "Wilayah Aktif", value: "1", suffix: " provinsi", show: false },
  { label: "Kecepatan s/d", value: "1000", suffix: " Mbps", show: false },
  { label: "Pelanggan", value: "0", suffix: "+", show: false },
];

export const SITE_SETTINGS = {
  company: {
    brand_name: "Seven.net",
    legal_name: "PT ELESDELA WAHYU CYBERTECH",
    address:
      "Ruko Mutiara City Sidoarjo Kota, Unit/Blok RWU-20, Jl. Banjarbendo, Benda, Banjarbendo, Kec. Sidoarjo, Kabupaten Sidoarjo, Jawa Timur",
    logo_url: null, // Menggunakan /brand/sevennet-logo.png jika null
    logo_chip: true,
  },
  contact: {
    phone: "[isi nomor telepon]",
    whatsapp: "", // Contoh format internasional tanpa +: "6281234567890"
    email: "[isi email resmi]",
    address:
      "Ruko Mutiara City Sidoarjo Kota, Unit/Blok RWU-20, Jl. Banjarbendo, Benda, Banjarbendo, Kec. Sidoarjo, Kabupaten Sidoarjo, Jawa Timur",
    hours: "Support 24/7",
  },
  hero: {
    headline: "Internet Sat-set, Wat-wet!",
    subheadline: "Menjangkau Jawa Timur, segera hadir di Sulawesi Tengah.",
  },
  claims: RAW_CLAIMS.filter((c) => c.show),
  network_status: [
    { label: "Backbone", status: "online" },
    { label: "Interkoneksi", status: "online" },
    { label: "Jaringan Fiber", status: "online" },
    { label: "Support 24/7", status: "online" },
  ],
  nms_url: "https://nms.example.com",
  about: {
    title: "Seven.net, jaringan anak kota",
    body: "Seven.net adalah layanan internet Full Fiber Optik dari PT ELESDELA WAHYU CYBERTECH. Kami bangun jaringan dari Sidoarjo untuk Jawa Timur, biar kerja, sekolah, streaming, sampai mabar semuanya lancar jaya.",
    vision: "Menghubungkan masyarakat dengan jaringan terdepan.",
    points: [
      "Full Fiber Optik sampai rumah",
      "Dukungan teknis 24/7",
      "Ekspansi: Jawa Timur → Sulawesi Tengah",
    ],
  },
  loading_tips: [
    "Tips: restart router bukan solusi semua masalah.",
    "Tips: taruh router di tengah rumah, jangan di dalam lemari.",
    "Tips: kabel LAN masih juara buat mabar ranked.",
    "Tips: ganti password WiFi dari 12345678, serius.",
    "Tips: fiber optik itu cahaya, bukan sinyal ajaib.",
  ],
  privacy_version: "privacy-v1",
};

export const PACKAGES = [
  {
    name: "Starter",
    category: "rumahan",
    speed_mbps: 30,
    price_idr: 175000,
    is_popular: false,
    vehicle: "scooter",
    tagline: "",
    features: ["Unlimited tanpa FUP", "Router WiFi", "Cocok 2-4 perangkat"],
  },
  {
    name: "Standard",
    category: "rumahan",
    speed_mbps: 50,
    price_idr: 275000,
    is_popular: true,
    vehicle: "sport",
    tagline: "",
    features: [
      "Unlimited tanpa FUP",
      "Router WiFi dual band",
      "Cocok 5-8 perangkat",
      "Prioritas support",
    ],
  },
  {
    name: "Premium",
    category: "rumahan",
    speed_mbps: 100,
    price_idr: 425000,
    is_popular: false,
    vehicle: "supercar",
    tagline: "",
    features: [
      "Unlimited tanpa FUP",
      "Router WiFi 6",
      "Cocok 10+ perangkat",
      "Prioritas support",
    ],
  },
  {
    name: "Business Lite",
    category: "bisnis",
    speed_mbps: 50,
    price_idr: 650000,
    is_popular: false,
    vehicle: "sport",
    tagline: "",
    features: ["Dedicated support", "SLA bisnis", "IP publik (opsional)"],
  },
  {
    name: "Business Pro",
    category: "bisnis",
    speed_mbps: 100,
    price_idr: 1250000,
    is_popular: true,
    vehicle: "supercar",
    tagline: "",
    features: [
      "Dedicated support",
      "SLA bisnis",
      "IP publik",
      "Monitoring jaringan",
    ],
  },
  {
    name: "Enterprise",
    category: "bisnis",
    speed_mbps: 1000,
    price_idr: null,
    is_popular: false,
    vehicle: "heli",
    tagline: "",
    features: [
      "Dedicated fiber",
      "Bandwidth simetris",
      "Account manager",
      "Solusi custom",
    ],
  },
];

export const COVERAGE = [
  {
    id: "prov-jatim",
    name: "Jawa Timur",
    status: "aktif",
    regencies: [
      {
        id: "reg-sidoarjo",
        name: "Kabupaten Sidoarjo",
        status: "aktif",
        districts: [
          {
            id: "dist-sidoarjo",
            name: "Sidoarjo",
            status: "ftth",
          },
        ],
      },
    ],
  },
  {
    id: "prov-sulteng",
    name: "Sulawesi Tengah",
    status: "segera",
    regencies: [],
  },
];

export const TESTIMONIALS = [
  {
    name: "Pelanggan Contoh 1",
    role: "Gamer",
    location: "Sidoarjo",
    content: "Ping stabil pas mabar, gak ada drama lag. (Testimoni contoh)",
  },
  {
    name: "Pelanggan Contoh 2",
    role: "Pemilik UMKM",
    location: "Sidoarjo",
    content:
      "Kasir online lancar, pelanggan bisa bayar QRIS tanpa nunggu. (Testimoni contoh)",
  },
  {
    name: "Pelanggan Contoh 3",
    role: "Pekerja Remote",
    location: "Jawa Timur",
    content: "Meeting video seharian aman jaya. (Testimoni contoh)",
  },
];

export const LEGAL_DOCS = {
  privacy: {
    version: "privacy-v1",
    text: `KEBIJAKAN PRIVASI

PT ELESDELA WAHYU CYBERTECH ("Seven.net") bertindak sebagai Pengendali Data Pribadi sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.

1. Data yang kami kumpulkan: nama, nomor telepon, email, alamat instalasi, dan pesan yang Anda kirim melalui formulir atau kanal kontak resmi kami.
2. Tujuan: menghubungi Anda terkait permintaan layanan, survei lokasi, dan informasi berlangganan.
3. Keamanan: kami menjaga kerahasiaan data pribadi yang Anda kirimkan dan membatasi akses hanya kepada tim yang berwenang.
4. Retensi: data permintaan yang telah selesai diproses akan dihapus sesuai ketentuan retensi internal atau atas permintaan Anda.
5. Hak Anda: mengakses, memperbaiki, menghapus data, dan menarik persetujuan dengan menghubungi kontak resmi kami.
6. Kontak pengendali data: Ruko Mutiara City Sidoarjo Kota, Unit/Blok RWU-20, Jl. Banjarbendo, Benda, Banjarbendo, Kec. Sidoarjo, Kabupaten Sidoarjo, Jawa Timur.`,
  },
  terms: {
    version: "terms-v1",
    text: `SYARAT & KETENTUAN

Layanan internet Seven.net diselenggarakan oleh PT ELESDELA WAHYU CYBERTECH.

1. Ketersediaan layanan bergantung pada hasil survei lokasi.
2. Harga, kecepatan, dan fitur paket dapat berubah sewaktu-waktu dan akan diinformasikan sebelumnya.
3. Pelanggan wajib menggunakan layanan sesuai hukum yang berlaku di Indonesia.
4. Ketentuan lengkap tercantum pada perjanjian berlangganan.`,
  },
};

const toVerdict = (status) =>
  status === "aktif" || status === "ftth" ? "tersedia" : "segera";

export function checkCoverage(rawQuery) {
  const q = String(rawQuery || "").trim().replace(/\s+/g, " ");
  if (q.length < 2) {
    throw new Error("Masukkan minimal 2 huruf nama kota/kecamatan.");
  }
  const needle = q.toLowerCase();
  const results = [];

  for (const prov of COVERAGE) {
    for (const reg of prov.regencies || []) {
      for (const dist of reg.districts || []) {
        if (results.length < 5 && dist.name.toLowerCase().includes(needle)) {
          results.push({
            name: `Kec. ${dist.name}`,
            parent: `${reg.name}, ${prov.name}`,
            status: dist.status,
            verdict: toVerdict(dist.status),
            province_id: prov.id,
            district_id: dist.id,
          });
        }
      }
    }
  }

  let regHits = 0;
  for (const prov of COVERAGE) {
    for (const reg of prov.regencies || []) {
      if (regHits < 5 && reg.name.toLowerCase().includes(needle)) {
        regHits += 1;
        results.push({
          name: reg.name,
          parent: prov.name,
          status: reg.status,
          verdict: toVerdict(reg.status),
          province_id: prov.id,
          district_id: null,
        });
      }
    }
  }

  let provHits = 0;
  for (const prov of COVERAGE) {
    if (provHits < 3 && prov.name.toLowerCase().includes(needle)) {
      provHits += 1;
      results.push({
        name: prov.name,
        parent: "Provinsi",
        status: prov.status,
        verdict: toVerdict(prov.status),
        province_id: prov.id,
        district_id: null,
      });
    }
  }

  let verdict = "belum";
  if (results.some((r) => r.verdict === "tersedia")) {
    verdict = "tersedia";
  } else if (results.length > 0) {
    verdict = "segera";
  }

  return { verdict, results: results.slice(0, 8) };
}
