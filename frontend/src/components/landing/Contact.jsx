import { Phone, Mail, MapPin, MessageCircle, Clock } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import { ContactForm } from "./ContactForm";
import { SectionTitle } from "./bits";

export const waLink = (num) => (num ? `https://wa.me/${num.replace(/\D/g, "")}?text=${encodeURIComponent("Halo Seven.net, saya mau tanya soal layanan internet.")}` : null);

const CallRow = ({ icon: Icon, label, value, href, testId }) => (
  <a href={href || undefined} className={`flex items-center gap-4 rounded-2xl bg-white/5 px-4 py-3.5 transition-colors ${href ? "hover:bg-white/10" : "pointer-events-none"}`} data-testid={testId}>
    <span className="grid place-items-center h-11 w-11 rounded-full bg-[#0B55DB]/40 text-[#8fbcff]"><Icon className="h-5 w-5" /></span>
    <span className="min-w-0">
      <span className="block text-[11px] font-hud text-[#C9B8E8]">{label}</span>
      <span className="block text-sm text-white break-words">{value}</span>
    </span>
  </a>
);

export const Contact = () => {
  const { settings } = useSite();
  const c = settings?.contact || {};
  const wa = waLink(c.whatsapp);
  return (
    <section id="kontak" className="relative min-h-screen px-5 sm:px-10 lg:px-16 pt-24 pb-36 lg:pb-24" aria-labelledby="kontak-title">
      <SectionTitle id="kontak-title" kicker="DISPATCH · MALAM PESISIR" title="Hubungi Kami" sub="Mau pasang, upgrade, atau sekadar tanya-tanya? Kirim permintaan ke tim Seven.net." />
      <div className="grid lg:grid-cols-[380px_1fr] gap-6 items-start [&>*]:min-w-0">
        <div className="mx-auto w-full max-w-[380px] rounded-[36px] border-[8px] border-[#1A0B3B] bg-[#12072B]/90 backdrop-blur p-5 shadow-[0_0_50px_rgba(0,229,212,0.25)]" data-testid="contact-phone-ui">
          <div className="text-center py-6">
            <p className="font-hud text-[11px] text-[#00E5D4] blink">OPEN CHANNEL · SUPPORT</p>
            <p className="font-display text-4xl text-white mt-2">Seven.net</p>
            <p className="text-xs text-[#C9B8E8]">{c.hours || "Support 24/7"}</p>
          </div>
          <div className="space-y-2">
            <CallRow icon={Phone} label="TELEPON" value={c.phone || "-"} href={c.phone && /\d/.test(c.phone) ? `tel:${c.phone.replace(/[^\d+]/g, "")}` : null} testId="contact-phone-link" />
            <CallRow icon={MessageCircle} label="WHATSAPP" value={c.whatsapp || "Belum diatur"} href={wa} testId="contact-whatsapp-link" />
            <CallRow icon={Mail} label="EMAIL" value={c.email || "-"} href={c.email && c.email.includes("@") ? `mailto:${c.email}` : null} testId="contact-email-link" />
            <CallRow icon={MapPin} label="KANTOR" value={c.address || "-"} testId="contact-address" />
            <CallRow icon={Clock} label="JAM LAYANAN" value={c.hours || "Support 24/7"} testId="contact-hours" />
          </div>
          <a href={wa || undefined} aria-disabled={!wa} target="_blank" rel="noopener noreferrer"
            className={`mt-5 flex items-center justify-center gap-2 rounded-full py-3.5 font-hud text-xs ${wa ? "bg-[#25D366] text-[#0B0420] hover:brightness-110" : "bg-white/10 text-[#C9B8E8] pointer-events-none"}`}
            data-testid="contact-whatsapp-button">
            <MessageCircle className="h-4 w-4" /> CHAT VIA WHATSAPP
          </a>
        </div>
        <ContactForm />
      </div>
    </section>
  );
};

