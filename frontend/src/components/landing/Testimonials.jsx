import { useRef } from "react";
import { ChevronLeft, ChevronRight, Heart, Wifi, BatteryFull } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import { SectionTitle } from "./bits";

export const Testimonials = () => {
  const { testimonials } = useSite();
  const track = useRef(null);
  const slide = (dir) => track.current?.scrollBy({ left: dir * track.current.clientWidth, behavior: "smooth" });
  return (
    <section id="testimoni" className="relative min-h-screen px-5 sm:px-10 lg:px-16 pt-24 pb-36 lg:pb-24 grid lg:grid-cols-2 gap-10 items-center" aria-labelledby="testimoni-title">
      <SectionTitle id="testimoni-title" kicker="FEED KOTA · KATA WARGA" title="Testimoni" sub="Swipe layar HP buat lihat cerita warga kota. (Data contoh, akan diganti testimoni asli.)" />
      <div className="mx-auto w-[300px] sm:w-[330px] rounded-[42px] border-[10px] border-[#1A0B3B] bg-[#0B0420] shadow-[0_0_60px_rgba(255,46,147,0.35)] overflow-hidden" data-testid="testimonial-phone">
        <div className="flex justify-between px-5 pt-3 text-[10px] font-hud text-white">
          <span>19:07</span><span className="inline-flex gap-1"><Wifi className="h-3 w-3" /><BatteryFull className="h-3 w-3" /></span>
        </div>
        <div className="px-5 py-3 border-b border-white/10 font-display text-xl text-sunset not-italic">KotaGram</div>
        <div ref={track} className="flex overflow-x-auto snap-x-mand no-scrollbar" data-testid="testimonial-track">
          {testimonials.map((t, i) => (
            <article key={t.name + i} className="min-w-full p-5 h-[380px] flex flex-col" data-testid={`testimonial-card-${i}`}>
              <div className="flex items-center gap-3">
                <span className="grid place-items-center h-11 w-11 rounded-full text-[#12072B] font-bold" style={{ background: "var(--sunset)" }}>{t.name[0]}</span>
                <div>
                  <p className="text-sm font-semibold text-white">{t.name}</p>
                  <p className="text-xs text-[#C9B8E8]">{[t.role, t.location].filter(Boolean).join(" · ")}</p>
                </div>
              </div>
              <div className="mt-4 rounded-2xl p-4 flex-1 bg-gradient-to-br from-[#33328A]/60 to-[#8B2FC9]/30 border border-white/10">
                <p className="text-[15px] leading-relaxed text-white">“{t.content}”</p>
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs text-[#C9B8E8]"><Heart className="h-4 w-4 text-[#FF2E93]" /> #SatSetBareng</div>
            </article>
          ))}
          {testimonials.length === 0 && <p className="p-6 text-sm text-[#C9B8E8]">Belum ada testimoni.</p>}
        </div>
        <div className="flex justify-between px-5 pb-5">
          <button type="button" onClick={() => slide(-1)} className="p-2 rounded-full bg-white/10 hover:bg-white/20" aria-label="Testimoni sebelumnya" data-testid="testimonial-prev"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" onClick={() => slide(1)} className="p-2 rounded-full bg-white/10 hover:bg-white/20" aria-label="Testimoni berikutnya" data-testid="testimonial-next"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
    </section>
  );
};
