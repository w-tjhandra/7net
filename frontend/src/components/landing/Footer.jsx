import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";
import { useSite } from "@/context/SiteContext";
import { scrollToId } from "@/lib/api";

const ADDRESS = "Ruko Mutiara City Sidoarjo Kota, Unit/Blok RWU-20, Jl. Banjarbendo, Benda, Banjarbendo, Kec. Sidoarjo, Kabupaten Sidoarjo, Jawa Timur";
const linkCls = "font-menu text-base text-[#ECE4FF] hover:text-[#00E5D4] transition-colors text-left";

export const Footer = () => {
  const { selectService, settings } = useSite();
  const co = settings?.company || {};
  const pick = (svc) => { if (svc) selectService(svc); scrollToId(svc ? "kontak" : "paket"); };
  const Btn = ({ onClick, children, testId }) => <button type="button" onClick={onClick} className={linkCls} data-testid={testId}>{children}</button>;
  return (
    <footer data-ui className="relative z-10 bg-[#0B0420]/95 border-t border-[#FF2E93]/30 px-5 sm:px-10 lg:px-16 pt-14 pb-24 transition-opacity duration-300" data-testid="site-footer">
      <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 text-sm text-[#C9B8E8] max-w-sm" data-testid="footer-address">{co.address || ADDRESS}</p>
        </div>
        <div>
          <p className="font-menu text-base text-white mb-3">LAYANAN</p>
          <ul className="space-y-2">
            <li><Btn onClick={() => pick("")} testId="footer-link-rumahan">Internet Rumahan</Btn></li>
            <li><Btn onClick={() => pick("")} testId="footer-link-bisnis">Internet Bisnis</Btn></li>
            <li><Btn onClick={() => pick("enterprise|")} testId="footer-link-korporasi">Internet Korporasi</Btn></li>
          </ul>
        </div>
        <div>
          <p className="font-menu text-base text-white mb-3">PERUSAHAAN</p>
          <ul className="space-y-2"><li><Btn onClick={() => scrollToId("tentang")} testId="footer-link-about">Tentang Seven.net</Btn></li></ul>
        </div>
        <div>
          <p className="font-menu text-base text-white mb-3">BANTUAN</p>
          <ul className="space-y-2">
            <li><Btn onClick={() => pick("informasi|")} testId="footer-link-help">Pusat Bantuan</Btn></li>
            <li><Btn onClick={() => window.dispatchEvent(new Event("open-status"))} testId="footer-link-status">Status Jaringan</Btn></li>
            <li><Link to="/syarat-ketentuan" className={linkCls} data-testid="footer-link-terms">Syarat &amp; Ketentuan</Link></li>
            <li><Link to="/kebijakan-privasi" className={linkCls} data-testid="footer-link-privacy">Kebijakan Privasi</Link></li>
            <li><Btn onClick={() => scrollToId("kontak")} testId="footer-link-contact">Hubungi Kami</Btn></li>
          </ul>
        </div>
      </div>
      <p className="mt-12 text-xs text-[#C9B8E8]" data-testid="footer-copyright">© 2026 {co.legal_name || "PT ELESDELA WAHYU CYBERTECH"}, {co.brand_name || "Seven.net"}. Semua hak dilindungi.</p>
    </footer>
  );
};
