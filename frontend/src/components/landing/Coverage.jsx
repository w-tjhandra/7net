import { useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import { STATUS_LABEL, errorText, pub } from "@/lib/api";
import { CoverageMap } from "./CoverageMap";
import { SectionTitle, StatusPill } from "./bits";
import { WaitlistDialog } from "./WaitlistDialog";

const VERDICT = {
  tersedia: ["aktif", "Mantap, jaringan Seven.net sudah tersedia di area ini!"],
  segera: ["segera", "Area ini masuk rencana. Segera hadir!"],
  belum: ["belum", "Belum ada jaringan di area ini. Masuk waiting list dulu yuk."],
};

const Drill = ({ provinces, path, setPath }) => {
  const prov = provinces.find((p) => p.name === path[0]);
  const reg = prov?.regencies.find((r) => r.name === path[1]);
  const items = reg ? reg.districts : prov ? prov.regencies : provinces;
  const level = reg ? "Kecamatan" : prov ? "Kota/Kabupaten" : "Provinsi";
  return (
    <div className="hud-panel p-5" data-testid="coverage-drilldown">
      <nav className="flex flex-wrap items-center gap-1 text-sm font-menu text-[#C9B8E8] mb-4" aria-label="Breadcrumb wilayah">
        <button type="button" onClick={() => setPath([])} className="hover:text-white" data-testid="coverage-crumb-root">INDONESIA</button>
        {path.map((p, i) => (
          <span key={p} className="inline-flex items-center gap-1"><ChevronRight className="h-3 w-3" />
            <button type="button" onClick={() => setPath(path.slice(0, i + 1))} className="hover:text-white">{p.toUpperCase()}</button>
          </span>
        ))}
      </nav>
      <p className="text-xs text-[#C9B8E8] mb-2">{level}</p>
      <ul className="space-y-2 max-h-72 overflow-auto pr-1">
        {items.map((it) => (
          <li key={it.id}>
            <button type="button" disabled={!!reg} onClick={() => setPath([...path, it.name])}
              className="w-full flex items-center justify-between gap-3 rounded-lg bg-white/5 hover:bg-white/10 disabled:hover:bg-white/5 px-3 py-2.5 text-left transition-colors"
              data-testid={`coverage-item-${it.name.toLowerCase().replace(/\s+/g, "-")}`}>
              <span className="text-sm text-white">{it.name}</span>
              <StatusPill status={it.status}>{STATUS_LABEL[it.status]}</StatusPill>
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="text-sm text-[#C9B8E8]">Data wilayah segera ditambahkan.</li>}
      </ul>
    </div>
  );
};

const Checker = ({ onWaitlist }) => {
  const [q, setQ] = useState("");
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  const check = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      setRes((await pub.get("/coverage/check", { params: { q } })).data);
    } catch (ex) {
      setErr(errorText(ex, "Masukkan minimal 2 huruf nama kota/kecamatan."));
    }
  };
  const v = res && VERDICT[res.verdict];
  return (
    <div className="hud-panel p-5" data-testid="coverage-checker">
      <form onSubmit={check} className="flex gap-2 min-w-0">
        <label htmlFor="cov-q" className="sr-only">Kota atau kecamatan</label>
        <input id="cov-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={60} placeholder="Ketik kota / kecamatan, mis. Sidoarjo"
          className="flex-1 min-w-0 rounded-lg bg-[#0B0420] border border-white/15 px-4 py-3 text-sm text-white placeholder:text-[#9b8cbf]" data-testid="coverage-check-input" />
        <button type="submit" className="btn-sunset rounded-lg px-5 font-hud text-xs inline-flex items-center gap-2" data-testid="coverage-check-button"><Search className="h-4 w-4" />CEK</button>
      </form>
      {err && <p className="mt-3 text-sm text-[#FFA8B6]" role="alert">{err}</p>}
      {v && (
        <div className="mt-4" data-testid="coverage-check-result" aria-live="polite">
          <StatusPill status={v[0]} testId="coverage-check-verdict">{res.verdict.toUpperCase()}</StatusPill>
          <p className="mt-2 text-sm text-white">{v[1]}</p>
          <ul className="mt-2 text-xs text-[#C9B8E8] space-y-1">
            {res.results.map((r) => <li key={r.name + r.parent}>{r.name} · {r.parent} · {STATUS_LABEL[r.status]}</li>)}
          </ul>
          {res.verdict !== "tersedia" && (
            <button type="button" onClick={() => onWaitlist(res.results[0])} className="mt-4 btn-brand rounded-full px-5 py-2.5 font-hud text-xs" data-testid="coverage-waitlist-button">DAFTAR WAITING LIST</button>
          )}
        </div>
      )}
    </div>
  );
};

export const Coverage = () => {
  const { coverage } = useSite();
  const [path, setPath] = useState([]);
  const [wait, setWait] = useState(null);
  return (
    <section id="coverage" className="relative min-h-screen px-5 sm:px-10 lg:px-16 pt-24 pb-36 lg:pb-24" aria-labelledby="coverage-title">
      <SectionTitle id="coverage-title" kicker="PETA SINYAL · JELAJAHI WILAYAH" title="Jangkauan Jaringan" sub="Lihat wilayah yang sudah terhubung dan area yang akan segera menyusul." />
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-6 [&>*]:min-w-0">
        <CoverageMap provinces={coverage} focus={path[0] || null} onPick={(n) => setPath(n ? [n] : [])} />
        <div className="space-y-6 min-w-0">
          <Drill provinces={coverage} path={path} setPath={setPath} />
          <Checker onWaitlist={(r) => setWait(r || {})} />
        </div>
      </div>
      <WaitlistDialog open={!!wait} preset={wait} onClose={() => setWait(null)} provinces={coverage} />
    </section>
  );
};

