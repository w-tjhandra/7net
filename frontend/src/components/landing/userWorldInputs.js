import { useEffect } from "react";
import { toast } from "sonner";
import { prefersReducedMotion } from "@/lib/api";
import { world } from "@/lib/world";

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

export function useWorldInputs() {
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      world.progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    };
    const reduce = prefersReducedMotion();
    const onMove = (e) => {
      if (reduce) return;
      world.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      world.mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onTilt = (e) => {
      if (reduce || e.gamma == null) return;
      world.mouse.x = Math.max(-1, Math.min(1, e.gamma / 30));
      world.mouse.y = Math.max(-1, Math.min(1, (e.beta - 45) / 40));
    };
    let seq = [];
    const onKey = (e) => {
      seq = [...seq, e.key].slice(-KONAMI.length);
      if (seq.join() === KONAMI.join()) {
        world.fireworks = 1;
        toast("Cheat aktif: kembang api se-kota! (Bandwidth tetap sesuai paket ya)");
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("deviceorientation", onTilt);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
}
