import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Send } from "lucide-react";
import { useSite } from "@/context/SiteContext";
import { errorText, submitStaticForm } from "@/lib/api";

const field = "w-full rounded-lg bg-[#0B0420]/80 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-[#9b8cbf] focus:border-[#00E5D4] transition-colors";
const PHONE_RE = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;
const EMPTY = { name: "", phone: "", email: "", service: "", address: "", message: "", consent: false, website: "" };

const Field = ({ id, label, children }) => (
  <div>
    <label htmlFor={id} className="block text-xs font-hud text-[#C9B8E8] mb-1.5">{label}</label>
    {children}
  </div>
);

export const ContactForm = () => {
  const { packages, selected, settings } = useSite();
  const legalName = settings?.company?.legal_name || "PT ELESDELA WAHYU CYBERTECH";
  const [f, setF] = useState(EMPTY);
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (selected.v) setF((p) => ({ ...p, service: selected.v }));
  }, [selected]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (f.website) {
      setStatus({ ok: true, text: "Pesan berhasil dikirim! Tim kami akan segera menghubungi Anda." });
      setF(EMPTY);
      return;
    }
    if (!PHONE_RE.test(f.phone.replace(/[\s\-()]/g, ""))) {
      return setStatus({ ok: false, text: "Format nomor HP belum benar (contoh: 0812xxxxxxx)." });
    }
    const [service_interest, package_name] = f.service.split("|");
    const serviceLabel = package_name
      ? `${service_interest} (${package_name})`
      : service_interest || "Informasi Umum";

    setBusy(true);
    try {
      const r = await submitStaticForm({
        kind: "lead",
        contact: settings?.contact,
        payload: {
          name: f.name,
          phone: f.phone,
          email: f.email,
          service_interest,
          package_name: package_name || null,
          address: f.address,
          message: f.message,
          consent: f.consent,
        },
        summaryLines: [
          "Halo Seven.net, saya ingin mengajukan permintaan layanan:",
          `Nama: ${f.name}`,
          `Telepon: ${f.phone}`,
          `Email: ${f.email}`,
          `Layanan: ${serviceLabel}`,
          f.address ? `Alamat Instalasi: ${f.address}` : null,
          f.message ? `Pesan: ${f.message}` : null,
        ],
      });
      setStatus({ ok: true, text: r.message, url: r.url, mode: r.mode });
      if (r.mode === "whatsapp" && r.url) {
        window.open(r.url, "_blank", "noopener,noreferrer");
      }
      setF(EMPTY);
    } catch (ex) {
      setStatus({ ok: false, text: errorText(ex, "Data belum valid, cek lagi ya.") });
    } finally {
      setBusy(false);
    }
  };

  const group = (cat) => packages.filter((p) => p.category === cat);
  return (
    <form onSubmit={submit} className="hud-panel p-6 sm:p-8 space-y-4" data-testid="contact-form" noValidate={false}>
      <span className="hud-corner tl" /><span className="hud-corner br" />
      <p className="font-hud text-[11px] text-[#00E5D4]">DISPATCH REQUEST · KONTAK</p>
      <input className="hidden" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} aria-hidden="true" name="website" />
      <div className="grid sm:grid-cols-2 gap-4">
        <Field id="c-name" label="NAMA LENGKAP"><input id="c-name" required minLength={2} maxLength={100} className={field} value={f.name} onChange={set("name")} data-testid="contact-name-input" /></Field>
        <Field id="c-phone" label="NOMOR TELEPON"><input id="c-phone" required type="tel" maxLength={20} placeholder="08xxxxxxxxxx" className={field} value={f.phone} onChange={set("phone")} data-testid="contact-phone-input" /></Field>
        <Field id="c-email" label="EMAIL"><input id="c-email" required type="email" maxLength={254} className={field} value={f.email} onChange={set("email")} data-testid="contact-email-input" /></Field>
        <Field id="c-service" label="LAYANAN YANG DIMINATI">
          <select id="c-service" required className={field} value={f.service} onChange={set("service")} data-testid="contact-service-select">
            <option value="">Pilih layanan</option>
            <optgroup label="Paket Rumahan">{group("rumahan").map((p) => <option key={p.name} value={`rumahan|${p.name}`}>Paket Rumahan · {p.name}</option>)}</optgroup>
            <optgroup label="Paket Bisnis">{group("bisnis").filter((p) => p.name !== "Enterprise").map((p) => <option key={p.name} value={`bisnis|${p.name}`}>Paket Bisnis · {p.name}</option>)}</optgroup>
            <option value="enterprise|">Enterprise / Korporasi</option>
            <option value="informasi|">Informasi Umum</option>
          </select>
        </Field>
      </div>
      <Field id="c-address" label="ALAMAT INSTALASI"><input id="c-address" maxLength={300} className={field} value={f.address} onChange={set("address")} data-testid="contact-address-input" /></Field>
      <Field id="c-msg" label="PESAN"><textarea id="c-msg" rows={4} maxLength={1000} className={field} value={f.message} onChange={set("message")} data-testid="contact-message-input" /></Field>
      <label className="flex gap-3 text-sm text-[#ECE4FF]">
        <input type="checkbox" required checked={f.consent} onChange={set("consent")} className="mt-1 accent-[#FF2E93]" data-testid="contact-consent-checkbox" />
        <span>Saya menyetujui pengumpulan dan pemrosesan data pribadi saya oleh {legalName} sesuai <Link to="/kebijakan-privasi" target="_blank" className="text-[#00E5D4] underline" data-testid="contact-privacy-link">Kebijakan Privasi</Link>.</span>
      </label>
      {status && (
        <div role="status" className="space-y-2">
          <p className={`text-sm ${status.ok ? "text-[#00E5D4]" : "text-[#FFA8B6]"}`} data-testid={status.ok ? "contact-success-message" : "contact-error-message"}>{status.text}</p>
          {status.ok && status.url && (
            <a
              href={status.url}
              target={status.mode === "whatsapp" ? "_blank" : undefined}
              rel={status.mode === "whatsapp" ? "noopener noreferrer" : undefined}
              className="inline-flex items-center gap-2 rounded-full bg-[#25D366] text-[#0B0420] px-5 py-2 font-hud text-xs hover:brightness-110"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {status.mode === "whatsapp" ? "BUKA WHATSAPP" : "KIRIM VIA EMAIL"}
            </a>
          )}
        </div>
      )}
      <button type="submit" disabled={busy} className="btn-sunset rounded-full px-8 py-3.5 font-hud text-xs inline-flex items-center gap-2 disabled:opacity-50" data-testid="contact-submit-button">
        <Send className="h-4 w-4" /> {busy ? "MENGIRIM..." : "KIRIM PESAN"}
      </button>
    </form>
  );
};
