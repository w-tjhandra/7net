import { useEffect, useState } from "react";
import { Rocket, Gauge } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import { scrollToId } from "@/lib/api";
import { MOTTO } from "@/lib/world";
import { CountUp } from "./bits";

const DEFAULT_HEADLINE = "Internet Sat-set, Wat-wet!";
const LEGACY_DEFAULT_HEADLINE = "Internet Fiber Optik Sat Set.";

const SpeedHud = () => {
  const [v, setV] = useState({ d: 92, u: 88, l: 6 });
  useEffect(() => {
    const id = setInterval(() => setV((p) => ({
      d: Math.max(60, Math.min(100, p.d + (Math.random() - 0.5) * 8)),
      u: Math.max(55, Math.min(100, p.u + (Math.random() - 0.5) * 8)),
      l: Math.max(3, Math.min(14, p.l + (Math.random() - 0.5) * 2)),
    })), 900);
    return () => clearInterval(id);
  }, []);
  const rows = [["Download", `${v.d.toFixed(0)} Mbps`], ["Upload", `${v.u.toFixed(0)} Mbps`], ["Latency", `${v.l.toFixed(0)} ms`]];
  return (
    <div className="hud-panel w-64 p-4" data-testid="hero-speed-hud">
      <span className="hud-corner tl" /><span className="hud-corner br" />
      <div className="flex items-center justify-between mb-3">
        <span className="font-hud text-[11px] text-[#C9B8E8] inline-flex items-center gap-2"><Gauge className="h-3.5 w-3.5 text-[#00E5D4]" />SPEEDOMETER</span>
        <span className="rounded-full bg-[#07204A] text-[#8fbcff] px-2 py-0.5 text-[10px] font-hud" data-testid="hero-speed-sim-label">SIMULASI</span>
      </div>
      {rows.map(([k, val]) => (
        <div key={k} className="flex items-baseline justify-between py-1.5 border-t border-white/5">
          <span className="text-xs text-[#C9B8E8]">{k}</span>
          <span className="font-hud text-lg text-white tabular-nums">{val}</span>
        </div>
      ))}
    </div>
  );
};

export const Hero = () => {
  const { settings, todMode } = useSite();
  const label = { siang: "SIANG", malam: "MALAM NEON" }[todMode] || "SUNSET";
  const hero = settings?.hero || { headline: DEFAULT_HEADLINE, subheadline: "Menjangkau Jawa Timur, segera hadir di Sulawesi Tengah." };
  const headline = hero.headline === LEGACY_DEFAULT_HEADLINE ? DEFAULT_HEADLINE : hero.headline;
  const claims = settings?.claims || [];
  return (
    <section id="beranda" className="relative min-h-[100svh] flex items-end lg:items-center px-5 sm:px-10 lg:px-16 pt-28 pb-40 lg:pb-16" aria-labelledby="hero-title">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0420]/80 via-[#0B0420]/35 to-transparent" aria-hidden="true" />
      <div className="relative max-w-3xl rise">
        <p className="font-hud text-[11px] text-[#00E5D4] mb-4">MISI #01 · COASTAL SIGNAL RUN · {label}</p>
        <h1 id="hero-title" className="font-display hero-title glitch text-5xl sm:text-6xl lg:text-8xl leading-[0.92] text-white drop-shadow-[0_5px_0_#33328A]" data-testid="hero-headline">
          {headline}
        </h1>
        <p className="mt-5 text-base md:text-lg text-[#ECE4FF] max-w-xl" data-testid="hero-subheadline">{hero.subheadline}</p>
        <p className="mt-5 font-display text-xl sm:text-2xl text-sunset not-italic" data-testid="hero-motto">{MOTTO.join(" ")}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={() => scrollToId("kontak")} className="btn-sunset rounded-full px-7 py-3.5 font-menu text-base inline-flex items-center gap-2" data-testid="hero-cta-register">
            <Rocket className="h-4 w-4" /> MULAI MISI: DAFTAR SEKARANG
          </button>
          <button type="button" onClick={() => scrollToId("paket")} className="btn-brand rounded-full px-7 py-3.5 font-menu text-base" data-testid="hero-cta-packages">LIHAT PAKET</button>
        </div>
        {claims.length > 0 && (
          <dl className="mt-10 flex flex-wrap gap-8" data-testid="hero-claims">
            {claims.map((c, i) => (
              <div key={c.label}>
                <dt className="text-xs text-[#C9B8E8]">{c.label}</dt>
                <dd className="font-hud text-3xl text-white"><CountUp value={c.value} suffix={c.suffix} testId={`hero-claim-${i}`} /></dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div className="hidden md:block absolute right-6 lg:right-16 bottom-24"><SpeedHud /></div>
    </section>
  );
};
