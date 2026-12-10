import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/api";

export const NeonCursor = () => {
  const ref = useRef(null);
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches || prefersReducedMotion()) return;
    const c = ref.current;
    const g = c.getContext("2d");
    const parts = [];
    const pos = { x: -100, y: -100 };
    let raf;
    const resize = () => { c.width = window.innerWidth; c.height = window.innerHeight; };
    const move = (e) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      parts.push({ x: pos.x, y: pos.y, life: 1, vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.5) * 1.2, hue: Math.random() < 0.5 ? "255,46,147" : "0,229,212" });
      if (parts.length > 60) parts.shift();
    };
    const draw = () => {
      g.clearRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = "lighter";
      parts.forEach((p) => {
        p.life -= 0.035;
        p.x += p.vx;
        p.y += p.vy;
        if (p.life <= 0) return;
        g.fillStyle = `rgba(${p.hue},${p.life * 0.8})`;
        g.beginPath();
        g.arc(p.x, p.y, 3 * p.life + 0.5, 0, Math.PI * 2);
        g.fill();
      });
      g.strokeStyle = "rgba(0,229,212,0.95)";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(pos.x, pos.y, 9, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = "#FF2E93";
      g.beginPath();
      g.arc(pos.x, pos.y, 2.5, 0, Math.PI * 2);
      g.fill();
      raf = requestAnimationFrame(draw);
    };
    resize();
    document.body.classList.add("has-neon-cursor");
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      document.body.classList.remove("has-neon-cursor");
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
    };
  }, []);
  return <canvas ref={ref} className="fixed inset-0 z-[200] pointer-events-none" aria-hidden="true" />;
};
