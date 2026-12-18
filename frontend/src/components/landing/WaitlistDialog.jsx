import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSite } from "@/context/SiteContext";
import { errorText, submitStaticForm } from "@/lib/api";

const field = "w-full rounded-lg bg-[#0B0420] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#9b8cbf]";
const PHONE_RE = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;
const EMPTY = { name: "", phone: "", email: "", province_id: "", district_id: "", consent: false, website: "" };

export const WaitlistDialog = ({ open, preset, onClose, provinces }) => {
  const { settings } = useSite();
  const [f, setF] = useState(EMPTY);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setF({ ...EMPTY, province_id: preset?.province_id || "", district_id: preset?.district_id || "" });
      setMsg(null);
    }
  }, [open, preset]);

  const selectedProvince = provinces.find((p) => p.id === f.province_id);
  const districts = (selectedProvince?.regencies || []).flatMap((r) =>
    r.districts.map((d) => ({ ...d, reg: r.name })),
  );
  const selectedDistrict = districts.find((d) => d.id === f.district_id);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (f.website) {
      setMsg({ ok: true, text: "Kamu sudah masuk waiting list! Kami kabari begitu jaringan sampai." });
      return;
    }
    if (!PHONE_RE.test(f.phone.replace(/[\s\-()]/g, ""))) {
      return setMsg({ ok: false, text: "Format nomor HP belum benar (contoh: 0812xxxxxxx)." });
    }
    setBusy(true);
    try {
      const r = await submitStaticForm({
        kind: "waiting-list",
        contact: settings?.contact,
        payload: {
          ...f,
          email: f.email || null,
          district_id: f.district_id || null,
        },
        summaryLines: [
          "Halo Seven.net, saya ingin daftar waiting list jaringan:",
          `Nama: ${f.name}`,
          `Nomor HP: ${f.phone}`,
          f.email ? `Email: ${f.email}` : null,
          selectedProvince ? `Provinsi: ${selectedProvince.name}` : null,
          selectedDistrict ? `Kecamatan: ${selectedDistrict.name} (${selectedDistrict.reg})` : null,
        ],
      });
      setMsg({ ok: true, text: r.message, url: r.url, mode: r.mode });
      if (r.mode === "whatsapp" && r.url) {
        window.open(r.url, "_blank", "noopener,noreferrer");
      }
    } catch (ex) {
      setMsg({ ok: false, text: errorText(ex, "Data belum valid, cek lagi ya.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-[#12072B] border-[#FF2E93]/40 text-white max-w-md" data-testid="waitlist-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl text-sunset">Waiting List</DialogTitle>
          <DialogDescription className="text-[#C9B8E8]">Kami kabari begitu jaringan Seven.net sampai di area kamu.</DialogDescription>
        </DialogHeader>
        {msg?.ok ? (
          <div className="space-y-3">
            <p className="text-[#00E5D4]" data-testid="waitlist-success">{msg.text}</p>
            {msg.url && (
              <a
                href={msg.url}
                target={msg.mode === "whatsapp" ? "_blank" : undefined}
                rel={msg.mode === "whatsapp" ? "noopener noreferrer" : undefined}
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] text-[#0B0420] px-5 py-2.5 font-hud text-xs hover:brightness-110"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {msg.mode === "whatsapp" ? "LANJUT KE WHATSAPP" : "KIRIM VIA EMAIL"}
              </a>
            )}
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <input className="hidden" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} aria-hidden="true" />
            <input required minLength={2} maxLength={100} placeholder="Nama lengkap" className={field} value={f.name} onChange={set("name")} data-testid="waitlist-name-input" aria-label="Nama lengkap" />
            <input required maxLength={20} placeholder="Nomor HP (08xx)" className={field} value={f.phone} onChange={set("phone")} data-testid="waitlist-phone-input" aria-label="Nomor HP" />
            <input type="email" maxLength={254} placeholder="Email (opsional)" className={field} value={f.email} onChange={set("email")} data-testid="waitlist-email-input" aria-label="Email" />
            <select required className={field} value={f.province_id} onChange={(e) => setF({ ...f, province_id: e.target.value, district_id: "" })} data-testid="waitlist-province-select" aria-label="Provinsi">
              <option value="">Pilih provinsi</option>
              {provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            {districts.length > 0 && (
              <select className={field} value={f.district_id} onChange={set("district_id")} data-testid="waitlist-district-select" aria-label="Kecamatan">
                <option value="">Kecamatan (opsional)</option>
                {districts.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.reg}</option>)}
              </select>
            )}
            <label className="flex gap-2 text-xs text-[#ECE4FF]">
              <input type="checkbox" required checked={f.consent} onChange={set("consent")} data-testid="waitlist-consent-checkbox" />
              <span>Saya setuju data saya diproses sesuai <Link to="/kebijakan-privasi" target="_blank" className="text-[#00E5D4] underline">Kebijakan Privasi</Link>.</span>
            </label>
            {msg && <p className="text-sm text-[#FFA8B6]" role="alert">{msg.text}</p>}
            <button disabled={busy} className="btn-sunset w-full rounded-full py-3 font-hud text-xs disabled:opacity-50" data-testid="waitlist-submit-button">{busy ? "MENGIRIM..." : "GABUNG WAITING LIST"}</button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
