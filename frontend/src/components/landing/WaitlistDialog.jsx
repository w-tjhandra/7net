import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Turnstile } from "@/components/Turnstile";
import { errorText, pub } from "@/lib/api";

const field = "w-full rounded-lg bg-[#0B0420] border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-[#9b8cbf]";

export const WaitlistDialog = ({ open, preset, onClose, provinces }) => {
  const empty = { name: "", phone: "", email: "", province_id: "", district_id: "", consent: false, website: "" };
  const [f, setF] = useState(empty);
  const [token, setToken] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [tsKey, setTsKey] = useState(0);

  useEffect(() => {
    if (open) {
      setF({ ...empty, province_id: preset?.province_id || "", district_id: preset?.district_id || "" });
      setMsg(null);
    }
  }, [open]);

  const districts = (provinces.find((p) => p.id === f.province_id)?.regencies || []).flatMap((r) => r.districts.map((d) => ({ ...d, reg: r.name })));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!token) return setMsg({ ok: false, text: "Selesaikan verifikasi anti-spam dulu ya." });
    setBusy(true);
    try {
      const body = { ...f, email: f.email || null, district_id: f.district_id || null, turnstile_token: token };
      const r = await pub.post("/waiting-list", body);
      setMsg({ ok: true, text: r.data.message });
    } catch (ex) {
      setMsg({ ok: false, text: errorText(ex, "Data belum valid, cek lagi ya.") });
    } finally {
      setBusy(false);
      setToken(null);
      setTsKey((k) => k + 1);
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
          <p className="text-[#00E5D4]" data-testid="waitlist-success">{msg.text}</p>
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
            <Turnstile key={tsKey} onToken={setToken} testId="waitlist-turnstile" />
            {msg && <p className="text-sm text-[#FFA8B6]" role="alert">{msg.text}</p>}
            <button disabled={busy} className="btn-sunset w-full rounded-full py-3 font-hud text-xs disabled:opacity-50" data-testid="waitlist-submit-button">{busy ? "MENGIRIM..." : "GABUNG WAITING LIST"}</button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
