import { useState } from "react";
import { Menu, X, Radar } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useSite } from "@/context/SiteContext";
import { scrollToId } from "@/lib/api";

const MENU = [["beranda", "Beranda"], ["paket", "Paket"], ["coverage", "Coverage"], ["tentang", "Tentang"], ["kontak", "Kontak"]];

export const Navbar = () => {
  const { settings } = useSite();
  const [open, setOpen] = useState(false);
  const go = (id) => { setOpen(false); scrollToId(id); };
  const nms = settings?.nms_url;
  return (
    <header data-ui className="fixed top-0 inset-x-0 z-40 px-3 sm:px-6 pt-3 transition-opacity duration-300">
      <nav className="hud-panel flex items-center justify-between gap-4 px-3 sm:px-5 py-2.5" aria-label="Navigasi utama">
        <button type="button" onClick={() => go("beranda")} aria-label="Seven.net beranda" data-testid="nav-logo"><Logo size="sm" /></button>
        <ul className="hidden lg:flex items-center gap-1">
          {MENU.map(([id, label]) => (
            <li key={id}>
              <button type="button" onClick={() => go(id)} data-testid={`nav-link-${id}`}
                className="font-menu text-[13px] px-3 py-2 rounded-md text-[#ECE4FF] hover:text-[#00E5D4] hover:bg-white/5 transition-colors">
                {label.toUpperCase()}
              </button>
            </li>
          ))}
        </ul>
        <div className="hidden lg:flex items-center gap-2">
          <a href={nms || "#"} target="_blank" rel="noopener noreferrer" data-testid="nav-nms-button"
            className="btn-brand rounded-full px-4 py-2 text-xs font-menu inline-flex items-center gap-2"><Radar className="h-3.5 w-3.5" />AKSES NMS</a>
          <button type="button" onClick={() => go("kontak")} data-testid="nav-register-button" className="btn-sunset rounded-full px-5 py-2 text-xs font-menu">DAFTAR SEKARANG</button>
        </div>
        <button type="button" className="lg:hidden p-2 text-white" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Buka menu" data-testid="nav-mobile-toggle">
          {open ? <X /> : <Menu />}
        </button>
      </nav>
      {open && (
        <div className="lg:hidden hud-panel mt-2 p-3 flex flex-col gap-1" data-testid="nav-mobile-menu">
          {MENU.map(([id, label]) => (
            <button key={id} type="button" onClick={() => go(id)} className="text-left font-menu text-base px-3 py-3 rounded-md hover:bg-white/5" data-testid={`nav-mobile-link-${id}`}>{label}</button>
          ))}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <a href={nms || "#"} target="_blank" rel="noopener noreferrer" className="btn-brand rounded-full px-4 py-2.5 text-xs font-menu text-center">AKSES NMS</a>
            <button type="button" onClick={() => go("kontak")} className="btn-sunset rounded-full px-4 py-2.5 text-xs font-menu">DAFTAR</button>
          </div>
        </div>
      )}
    </header>
  );
};
