import { useEffect, useState } from "react";
import { Activity, ChevronDown } from "lucide-react";
import { useSite } from "@/context/SiteContext";

const DOT = { online: "bg-[#00E5D4]", gangguan: "bg-[#FF4466]", maintenance: "bg-[#FFC857]" };
const LABEL = { online: "Normal", gangguan: "Gangguan", maintenance: "Maintenance" };

export const NetworkHud = () => {
  const { settings } = useSite();
  const [open, setOpen] = useState(false);
  const items = settings?.network_status || [];
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("open-status", show);
    return () => window.removeEventListener("open-status", show);
  }, []);
  if (!items.length) return null;
  return (
    <aside data-ui id="status" className="fixed left-3 bottom-3 z-30 transition-opacity duration-300" aria-label="Status jaringan" data-testid="network-status-hud">
      <div className="hud-panel w-56 overflow-hidden">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-full flex items-center justify-between px-3 py-2 font-hud text-[10px] text-[#C9B8E8]" data-testid="network-status-toggle">
          <span className="inline-flex items-center gap-2"><Activity className="h-3.5 w-3.5 text-[#00E5D4]" />NOC · STATUS JARINGAN</span>
          <span className="inline-flex items-center gap-1">
            {!open && items.map((it) => <span key={it.label} className={`h-1.5 w-1.5 rounded-full blink ${DOT[it.status] || DOT.online}`} />)}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "" : "rotate-180"}`} />
          </span>
        </button>
        {open && (
          <ul className="px-3 pb-3 space-y-1.5">
            {items.map((it) => (
              <li key={it.label} className="flex items-center justify-between text-xs" data-testid={`network-status-${it.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}>
                <span className="text-white">{it.label}</span>
                <span className="inline-flex items-center gap-1.5 text-[#C9B8E8]">
                  <span className={`h-2 w-2 rounded-full blink ${DOT[it.status] || DOT.online}`} />{LABEL[it.status] || it.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
};
