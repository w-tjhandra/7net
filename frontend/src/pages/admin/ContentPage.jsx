import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock3,
  Inbox,
  Map,
  MessageSquareQuote,
  Package,
  PhoneCall,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { errorText, formatIDR } from "@/lib/api";
import { ResourceTable, inputCls } from "./ResourceTable";
import { useAdminApi } from "./useAdminApi";

const STAT_LABELS = [
  ["baru", "Lead baru", Inbox, "Perlu ditindaklanjuti"],
  ["dihubungi", "Sedang dihubungi", PhoneCall, "Dalam proses"],
  ["selesai", "Selesai", CheckCircle2, "Sudah ditangani"],
  ["spam", "Spam", ShieldAlert, "Perlu ditinjau"],
];

export function Dashboard({ role }) {
  const api = useAdminApi();
  const [s, setS] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const load = useCallback(() => {
    setLoading(true);
    setLoadError("");
    api("get", "/stats")
      .then(setS)
      .catch((e) => {
        const message = errorText(e);
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, [api]);
  useEffect(() => { load(); }, [load]);

  if (!s && loading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Memuat ringkasan">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="h-32 animate-pulse rounded-2xl border border-white/10 bg-white/5" />
        ))}
      </div>
    );
  }
  if (!s) {
    return (
      <div className="rounded-2xl border border-[#FFA8B6]/20 bg-[#3D0616]/30 p-6" data-testid="dashboard-load-error">
        <h2 className="font-semibold text-white">Ringkasan belum bisa dimuat</h2>
        <p className="mt-1 text-sm text-[#C9B8E8]">{loadError || "Terjadi kendala saat mengambil data."}</p>
        <button type="button" onClick={load} className="btn-brand mt-4 rounded-lg px-4 py-2 text-sm" disabled={loading}>
          {loading ? "Memuat..." : "Coba lagi"}
        </button>
      </div>
    );
  }

  const cards = [
    ...STAT_LABELS.map(([key, label, Icon, hint]) => ({
      id: `stat-leads-${key}`,
      label,
      value: s.leads?.[key] ?? 0,
      Icon,
      hint,
    })),
    { id: "stat-waitlist", label: "Daftar tunggu", value: s.waiting_list, Icon: Clock3, hint: "Menunggu layanan" },
    { id: "stat-packages", label: "Paket internet", value: s.packages, Icon: Package, hint: "Tersedia di situs" },
    { id: "stat-districts", label: "Kecamatan", value: s.districts, Icon: Map, hint: "Wilayah layanan" },
    { id: "stat-testimonials", label: "Testimoni", value: s.testimonials, Icon: MessageSquareQuote, hint: "Cerita pelanggan" },
  ];
  const actions = [
    { to: "/admin/leads", label: "Permintaan layanan", description: "Lihat dan tindak lanjuti calon pelanggan.", Icon: Inbox, roles: ["owner", "admin", "cs"] },
    { to: "/admin/waiting-list", label: "Daftar tunggu", description: "Cek calon pelanggan yang menunggu.", Icon: Clock3, roles: ["owner", "admin", "cs"] },
    { to: "/admin/packages", label: "Paket internet", description: "Atur paket yang tampil di website.", Icon: Package, roles: ["owner", "admin"] },
    { to: "/admin/coverage", label: "Wilayah layanan", description: "Perbarui area yang sudah terjangkau.", Icon: Map, roles: ["owner", "admin"] },
    { to: "/admin/company", label: "Profil perusahaan", description: "Ubah identitas dan logo Seven.net.", Icon: Building2, roles: ["owner", "admin"] },
  ].filter((action) => action.roles.includes(role));
  const newLeads = s.leads?.baru ?? 0;

  return (
    <div className="space-y-7" data-testid="admin-dashboard">
      <section className="flex flex-wrap items-end justify-between gap-4" aria-labelledby="dashboard-welcome">
        <div>
          <p className="text-sm font-medium text-[#00E5D4]">Ringkasan hari ini</p>
          <h2 id="dashboard-welcome" className="mt-1 text-xl font-semibold text-white sm:text-2xl">Semua operasional, lebih mudah dipantau.</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#C9B8E8]">Pantau permintaan pelanggan dan kelola informasi Seven.net dari satu tempat.</p>
        </div>
        <Link to="/admin/leads" className="btn-brand inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium">
          Lihat permintaan <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Statistik operasional">
        {cards.map(({ id, label, value, Icon, hint }) => (
          <article key={id} className="rounded-2xl border border-white/10 bg-white/[0.045] p-4 transition-colors hover:border-[#4D8BFF]/40 hover:bg-white/[0.07]" data-testid={id}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-[#C9B8E8]">{label}</p>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#0B55DB]/15 text-[#8FBCFF]">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-semibold tabular-nums text-white">{value ?? 0}</p>
            <p className="mt-1 text-xs text-[#8F81A8]">{hint}</p>
          </article>
        ))}
      </section>

      <section className="rounded-2xl border border-[#4D8BFF]/20 bg-[#0B55DB]/10 p-4 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:p-5" aria-live="polite">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0B55DB]/25 text-[#8FBCFF]">
            <Inbox className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-medium text-white">{newLeads ? `${newLeads} permintaan baru menunggu tindak lanjut` : "Tidak ada permintaan baru"}</h2>
            <p className="mt-1 text-sm text-[#C9B8E8]">{newLeads ? "Buka daftar permintaan untuk melihat detail dan memperbarui status." : "Permintaan pelanggan terbaru sudah tertangani."}</p>
          </div>
        </div>
        <Link to="/admin/leads" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-[#8FBCFF] hover:text-white sm:mt-0">
          Buka permintaan <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <section aria-labelledby="dashboard-shortcuts">
        <div className="mb-3">
          <h2 id="dashboard-shortcuts" className="font-semibold text-white">Akses cepat</h2>
          <p className="mt-1 text-sm text-[#C9B8E8]">Pilih tugas yang ingin Anda kerjakan.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {actions.map(({ to, label, description, Icon }) => (
            <Link key={to} to={to} className="group flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4 transition-colors hover:border-[#4D8BFF]/40 hover:bg-white/[0.07]">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 text-[#00E5D4]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-white">{label}</span>
                <span className="mt-1 block text-sm leading-5 text-[#8F81A8]">{description}</span>
              </span>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#8F81A8] transition-transform group-hover:translate-x-1 group-hover:text-white" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

const PKG_FIELDS = [
  { key: "name", label: "Nama" },
  { key: "category", label: "Kategori", type: "select", options: [["rumahan", "Rumahan"], ["bisnis", "Bisnis"]], default: "rumahan" },
  { key: "speed_mbps", label: "Kecepatan (Mbps)", type: "number", default: 50 },
  { key: "price_idr", label: "Harga Rp/bulan (kosongkan = Hubungi Kami)", type: "number" },
  { key: "vehicle", label: "Kendaraan 3D", type: "select", options: [["scooter", "Skuter"], ["sport", "Mobil sport"], ["supercar", "Supercar"], ["heli", "Helikopter"]], default: "sport" },
  { key: "features", label: "Fitur", type: "list" },
  { key: "sort_order", label: "Urutan", type: "number", default: 0 },
  { key: "is_popular", label: "Paling Populer", type: "bool" },
  { key: "is_published", label: "Tampilkan di website", type: "bool", default: true },
  { key: "is_placeholder", label: "Tandai sebagai data contoh", type: "bool" },
];

export const PackagesPage = () => (
  <ResourceTable path="packages" title="Paket" fields={PKG_FIELDS}
    columns={[["name", "Nama"], ["category", "Kategori"], ["speed_mbps", "Mbps"], ["price_idr", "Harga"], ["is_published", "Publik"]]}
    render={{ price_idr: (p) => formatIDR(p.price_idr), is_published: (p) => (p.is_published ? "Ya" : "Tidak") }} />
);

const T_FIELDS = [
  { key: "name", label: "Nama" }, { key: "role", label: "Peran" }, { key: "location", label: "Lokasi" },
  { key: "content", label: "Isi testimoni", type: "textarea" },
  { key: "is_published", label: "Tampilkan", type: "bool", default: true },
  { key: "is_placeholder", label: "Tandai sebagai data contoh", type: "bool" },
];

export const TestimonialsPage = () => (
  <ResourceTable path="testimonials" title="Testimoni" fields={T_FIELDS}
    columns={[["name", "Nama"], ["location", "Lokasi"], ["is_published", "Publik"]]}
    render={{ is_published: (t) => (t.is_published ? "Ya" : "Tidak") }} />
);

const statusOpts = (withFtth) => [["aktif", "Aktif"], ...(withFtth ? [["ftth", "FTTH"]] : []), ["segera", "Segera"]];

export function CoveragePage() {
  const [prov, setProv] = useState(null);
  const [reg, setReg] = useState(null);
  const base = [{ key: "name", label: "Nama" }, { key: "sort_order", label: "Urutan", type: "number", default: 0 }];
  return (
    <div className="grid xl:grid-cols-3 gap-4">
      <ResourceTable path="provinces" title="Provinsi" fields={[...base, { key: "status", label: "Status", type: "select", options: statusOpts(false), default: "aktif" }]}
        columns={[["name", "Nama"], ["status", "Status"]]} onSelect={(p) => { setProv(p); setReg(null); }} selectedId={prov?.id} />
      {prov ? (
        <ResourceTable key={prov.id} path="regencies" title={`Kota/Kab · ${prov.name}`} parent={{ key: "province_id", value: prov.id }}
          fields={[...base, { key: "status", label: "Status", type: "select", options: statusOpts(false), default: "aktif" }, { key: "is_placeholder", label: "Data contoh", type: "bool" }]}
          columns={[["name", "Nama"], ["status", "Status"]]} onSelect={setReg} selectedId={reg?.id} />
      ) : <p className="hud-panel p-4 text-sm text-[#C9B8E8]">Pilih provinsi untuk melihat kota/kabupaten.</p>}
      {reg ? (
        <ResourceTable key={reg.id} path="districts" title={`Kecamatan · ${reg.name}`} parent={{ key: "regency_id", value: reg.id }}
          fields={[...base, { key: "status", label: "Status", type: "select", options: statusOpts(true), default: "aktif" }, { key: "is_published", label: "Tampilkan", type: "bool", default: true }, { key: "is_placeholder", label: "Data contoh", type: "bool" }]}
          columns={[["name", "Nama"], ["status", "Status"]]} />
      ) : <p className="hud-panel p-4 text-sm text-[#C9B8E8]">Pilih kota/kabupaten untuk melihat kecamatan.</p>}
    </div>
  );
}

function SettingEditor({ s, onSaved }) {
  const api = useAdminApi();
  const legal = s.key.startsWith("legal_");
  const [text, setText] = useState(legal ? s.value.text : JSON.stringify(s.value, null, 2));
  const [version, setVersion] = useState(legal ? s.value.version : "");
  const [ph, setPh] = useState(!!s.is_placeholder);
  const save = async () => {
    let value;
    try { value = legal ? { version, text } : JSON.parse(text); } catch { return toast.error("Format JSON tidak valid"); }
    try { await api("put", `/settings/${s.key}`, { value, is_placeholder: ph }); toast.success("Tersimpan"); onSaved(); } catch (e) { toast.error(errorText(e)); }
  };
  return (
    <div className="hud-panel p-4 space-y-2" data-testid={`setting-${s.key}`}>
      <div className="flex items-center justify-between">
        <h3 className="font-hud text-xs text-white">{s.key}</h3>
        {s.is_placeholder && <span className="rounded bg-[#3D2B03] text-[#FFC857] px-1.5 py-0.5 text-[10px] font-hud">CONTOH / PLACEHOLDER</span>}
      </div>
      {legal && <input className={inputCls} value={version} onChange={(e) => setVersion(e.target.value)} aria-label="Versi" data-testid={`setting-${s.key}-version`} />}
      <textarea rows={legal ? 12 : 8} className={`${inputCls} font-mono text-xs`} value={text} onChange={(e) => setText(e.target.value)} data-testid={`setting-${s.key}-value`} />
      <div className="flex items-center justify-between">
        <label className="text-xs flex items-center gap-2"><input type="checkbox" checked={ph} onChange={(e) => setPh(e.target.checked)} />Masih data contoh</label>
        <button type="button" onClick={save} className="btn-sunset rounded-md px-4 py-1.5 text-xs font-hud" data-testid={`setting-${s.key}-save`}>SIMPAN</button>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const api = useAdminApi();
  const [items, setItems] = useState([]);
  const load = () => api("get", "/settings").then((all) => setItems(all.filter((s) => s.key !== "company"))).catch((e) => toast.error(errorText(e)));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-4">
      <p className="text-xs text-[#C9B8E8]">Klaim angka (claims) hanya tampil di website jika "show": true. Status jaringan: online / gangguan / maintenance.</p>
      <div className="grid lg:grid-cols-2 gap-4">{items.map((s) => <SettingEditor key={s.key + s.updated_at} s={s} onSaved={load} />)}</div>
    </div>
  );
}
