import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Check, Zap } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import { formatIDR, scrollToId } from "@/lib/api";
import { SectionTitle } from "./bits";

const Showroom = lazy(() => import("@/three/Showroom"));

const PackageCard = ({ pkg, maxSpeed, active, onSelect }) => {
  const ref = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 50 });
  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    setTilt({ rx: (0.5 - y) * 12, ry: (x - 0.5) * 14, px: x * 100 });
  };
  const slug = pkg.name.toLowerCase().replace(/\s+/g, "-");
  return (
    <article
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0, px: 50 })}
      onClick={onSelect}
      className={`hud-panel tilt-card cursor-pointer p-5 flex flex-col ${active ? "ring-2 ring-[#00E5D4]" : ""} ${pkg.is_popular ? "shadow-[0_0_40px_rgba(255,46,147,0.45)]" : ""}`}
      style={{ transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }}
      data-testid={`package-card-${slug}`}
    >
      <div className="holo pointer-events-none absolute inset-0 rounded-[14px]" style={{ backgroundPosition: `${tilt.px}% 50%` }} />
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="font-display text-2xl text-white">{pkg.name}</h3>
        {pkg.is_popular && <span className="rounded-full bg-[#FF2E93] text-white px-2.5 py-1 text-[10px] font-hud" data-testid={`package-popular-${slug}`}>PALING POPULER</span>}
      </div>
      <p className="font-hud text-3xl text-white tabular-nums">{pkg.speed_mbps}<span className="text-sm text-[#C9B8E8] ml-1">Mbps</span></p>
      <div className="mt-2 h-2 rounded-full bg-white/10 overflow-hidden" aria-label={`Kecepatan ${pkg.speed_mbps} Mbps`}>
        <div className="h-full" style={{ width: `${Math.max(8, (pkg.speed_mbps / maxSpeed) * 100)}%`, background: "var(--sunset)" }} />
      </div>
      <ul className="mt-4 space-y-1.5 text-sm text-[#ECE4FF] flex-1">
        {pkg.features.map((f) => <li key={f} className="flex gap-2"><Check className="h-4 w-4 text-[#00E5D4] shrink-0 mt-0.5" />{f}</li>)}
      </ul>
      <p className="mt-5 font-hud text-xl text-[#FFC857]" data-testid={`package-price-${slug}`}>
        {formatIDR(pkg.price_idr)}{pkg.price_idr != null && <span className="text-xs text-[#C9B8E8]">/bulan</span>}
      </p>
    </article>
  );
};

export const Packages = ({ quality }) => {
  const { packages, selectService } = useSite();
  const [mode, setMode] = useState("rumahan");
  const list = useMemo(() => packages.filter((p) => p.category === mode), [packages, mode]);
  const [selected, setSelected] = useState(null);
  const [boost, setBoost] = useState(0);
  const [inView, setInView] = useState(false);
  const stageRef = useRef(null);
  const current = list.find((p) => p.name === selected) || list.find((p) => p.is_popular) || list[0];
  const maxSpeed = Math.max(100, ...list.map((p) => p.speed_mbps));

  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "200px" });
    if (stageRef.current) obs.observe(stageRef.current);
    return () => obs.disconnect();
  }, []);

  const subscribe = () => {
    selectService(current.name === "Enterprise" ? "enterprise|" : `${current.category}|${current.name}`);
    scrollToId("kontak");
  };

  return (
    <section id="paket" className="relative min-h-screen px-5 sm:px-10 lg:px-16 pt-24 pb-36 lg:pb-24" aria-labelledby="paket-title">
      <SectionTitle id="paket-title" kicker="GARASI SINYAL · PILIH KELAS LAYANAN" title="Pilih Paket" sub="Temukan koneksi yang pas untuk rumah atau bisnismu. Semua full fiber, semua sat set." />
      <div className="inline-flex hud-panel p-1 mb-8" role="tablist" aria-label="Kategori paket">
        {[["rumahan", "Rumahan"], ["bisnis", "Bisnis"]].map(([k, label]) => (
          <button key={k} role="tab" aria-selected={mode === k} type="button" onClick={() => { setMode(k); setSelected(null); setBoost((b) => b + 1); }}
            className={`font-menu text-base px-6 py-2.5 rounded-[10px] transition-colors ${mode === k ? "bg-[#FF2E93] text-white" : "text-[#C9B8E8] hover:text-white"}`}
            data-testid={`package-mode-${k}`}>
            {label.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="grid lg:grid-cols-[1.1fr_1fr] gap-6">
        <div ref={stageRef} className="hud-panel garage-stage min-h-[320px] lg:min-h-[460px] overflow-hidden flex flex-col">
          <div className="relative flex-1 min-h-[260px]">
            <div className="garage-label pointer-events-none absolute left-4 top-4 z-10 font-hud text-[10px] text-[#C9B8E8]">
              <span className="text-[#00E5D4]">GARASI 01</span> · VEHICLE PREVIEW
            </div>
            {quality !== "off" && inView && current ? (
              <Suspense fallback={null}><Showroom vehicle={current.vehicle} boostKey={`${current.name}-${boost}`} /></Suspense>
            ) : (
              <div className="h-full grid place-items-center font-display text-6xl text-sunset">{current?.name}</div>
            )}
          </div>
          {current && (
            <div className="p-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4" data-testid="package-detail-panel">
              <div>
                <p className="font-hud text-[11px] text-[#C9B8E8]">TERPILIH · DRAG UNTUK PUTAR</p>
                <p className="font-display text-3xl text-white" data-testid="package-detail-name">{current.name} · {current.speed_mbps} Mbps</p>
                <p className="font-hud text-[#FFC857]">{formatIDR(current.price_idr)}{current.price_idr != null && "/bulan"}</p>
              </div>
              <button type="button" onClick={subscribe} className="btn-sunset rounded-full px-6 py-3 font-hud text-xs inline-flex items-center gap-2" data-testid="package-subscribe-button">
                <Zap className="h-4 w-4" /> LANGGANAN SEKARANG
              </button>
            </div>
          )}
        </div>
        <div className="grid sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4" data-testid="package-list">
          {list.map((p) => (
            <PackageCard key={p.name} pkg={p} maxSpeed={maxSpeed} active={current?.name === p.name}
              onSelect={() => { setSelected(p.name); setBoost((b) => b + 1); }} />
          ))}
          {list.length === 0 && <p className="text-[#C9B8E8]">Paket sedang disiapkan.</p>}
        </div>
      </div>
    </section>
  );
};
