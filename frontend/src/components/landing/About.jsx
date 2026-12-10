import { Radio, Cable, Headphones, Map } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import { SectionTitle } from "./bits";

const ICONS = [Cable, Headphones, Map];

export const About = () => {
  const { settings } = useSite();
  const a = settings?.about;
  if (!a) return <section id="tentang" className="min-h-screen" />;
  return (
    <section id="tentang" className="relative min-h-screen px-5 sm:px-10 lg:px-16 pt-24 pb-36 lg:pb-24 flex flex-col justify-center" aria-labelledby="tentang-title">
      <SectionTitle id="tentang-title" kicker="BILLBOARD KOTA · BERITA TERKINI" title="Tentang Seven.net" />
      <div className="hud-panel overflow-hidden max-w-5xl" data-testid="about-billboard">
        <div className="flex items-center gap-3 bg-[#FF2E93] text-white px-4 py-2 font-hud text-xs">
          <Radio className="h-4 w-4 blink" /> COASTAL DISPATCH · SEVEN.NET
        </div>
        <div className="overflow-hidden whitespace-nowrap border-b border-white/10 bg-[#0B0420]/60 py-2" aria-hidden="true">
          <div className="marquee inline-block font-hud text-xs text-[#FFC857]">
            {[0, 1].map((k) => <span key={k} className="px-6">{a.vision} · FULL FIBER OPTIK · SUPPORT 24/7 · JAWA TIMUR → SULAWESI TENGAH · SAT SET. WAT WET. DAS DES. · </span>)}
          </div>
        </div>
        <div className="grid md:grid-cols-[1.3fr_1fr] gap-8 p-6 sm:p-10">
          <div>
            <h3 className="font-display text-3xl sm:text-4xl text-white mb-4" data-testid="about-title">{a.title}</h3>
            <p className="text-[#ECE4FF] leading-relaxed" data-testid="about-body">{a.body}</p>
            <p className="mt-6 font-hud text-sm text-[#00E5D4]">VISI</p>
            <p className="text-lg text-white" data-testid="about-vision">{a.vision}</p>
          </div>
          <ul className="space-y-3">
            {(a.points || []).map((p, i) => {
              const Icon = ICONS[i % ICONS.length];
              return (
                <li key={p} className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-4 border border-[#0B55DB]/40">
                  <span className="grid place-items-center h-10 w-10 rounded-lg bg-[#0B55DB]/30 text-[#8fbcff]"><Icon className="h-5 w-5" /></span>
                  <span className="text-white">{p}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
};
