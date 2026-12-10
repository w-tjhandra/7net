import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/api";

export const CountUp = ({ value, suffix = "", testId }) => {
  const target = parseFloat(value) || 0;
  const [n, setN] = useState(prefersReducedMotion() ? target : 0);
  const ref = useRef(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const el = ref.current;
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      const t0 = performance.now();
      const tick = (t) => {
        const f = Math.min(1, (t - t0) / 1400);
        setN(target * (1 - Math.pow(1 - f, 3)));
        if (f < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [target]);
  const shown = Number.isInteger(target) ? Math.round(n).toLocaleString("id-ID") : n.toFixed(1);
  return <span ref={ref} data-testid={testId}>{shown}{suffix}</span>;
};

export const SectionTitle = ({ kicker, title, sub, id }) => (
  <div className="mb-10 max-w-2xl">
    <p className="font-hud text-[11px] text-[#00E5D4] mb-3">{kicker}</p>
    <h2 id={id} className="font-display text-4xl sm:text-5xl lg:text-6xl leading-[0.95] text-sunset drop-shadow-[0_3px_0_rgba(11,4,32,0.6)]">{title}</h2>
    {sub && <p className="mt-4 text-base md:text-lg text-[#ECE4FF]">{sub}</p>}
  </div>
);

export const StatusPill = ({ status, children, testId }) => {
  const map = {
    aktif: "bg-[#033830] text-[#00E5D4]",
    ftth: "bg-[#07204A] text-[#8fbcff]",
    segera: "bg-[#3D2B03] text-[#FFC857]",
    belum: "bg-[#3D0616] text-[#FFA8B6]",
  };
  return (
    <span data-testid={testId} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-hud ${map[status] || map.belum}`}>
      <span className={`h-1.5 w-1.5 rounded-full bg-current ${status === "segera" ? "blink" : ""}`} />
      {children}
    </span>
  );
};

