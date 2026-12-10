import { useEffect, useRef, useState } from "react";
import { Upload, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { errorText, getPublicSettings } from "@/lib/api";
import { inputCls } from "./ResourceTable";
import { useAdminApi } from "./useAdminApi";

const Row = ({ id, label, children }) => (
  <div><label htmlFor={id} className="block text-xs text-[#C9B8E8] mb-1">{label}</label>{children}</div>
);

export function CompanyPage() {
  const api = useAdminApi();
  const [c, setC] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  useEffect(() => {
    api("get", "/settings").then((all) => setC(all.find((s) => s.key === "company")?.value || {})).catch((e) => toast.error(errorText(e)));
  }, [api]);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast.error("Ukuran maksimal 2 MB");
    const form = new FormData();
    form.append("file", file);
    setBusy(true);
    try {
      const r = await api("post", "/assets", form);
      setC((p) => ({ ...p, logo_url: r.url }));
      toast.success("Logo terunggah. Klik Simpan untuk menerapkan.");
    } catch (ex) {
      toast.error(errorText(ex, "Upload gagal"));
    } finally {
      setBusy(false);
    }
  };
  const save = async () => {
    try {
      await api("put", "/settings/company", { value: c, is_placeholder: false });
      getPublicSettings(true).then(() => window.dispatchEvent(new Event("company-updated")));
      toast.success("Profil perusahaan disimpan");
    } catch (ex) {
      toast.error(errorText(ex));
    }
  };
  if (!c) return <p className="text-[#C9B8E8]">Memuat...</p>;
  const set = (k) => (e) => setC({ ...c, [k]: e.target.value });

  return (
    <div className="grid lg:grid-cols-[1fr_340px] gap-4" data-testid="company-page">
      <div className="hud-panel p-5 space-y-4">
        <h2 className="font-hud text-sm text-white">PROFIL PERUSAHAAN</h2>
        <Row id="co-brand" label="Nama brand"><input id="co-brand" maxLength={300} className={inputCls} value={c.brand_name || ""} onChange={set("brand_name")} data-testid="company-brand-input" /></Row>
        <Row id="co-legal" label="Nama badan usaha"><input id="co-legal" maxLength={300} className={inputCls} value={c.legal_name || ""} onChange={set("legal_name")} data-testid="company-legal-input" /></Row>
        <Row id="co-addr" label="Alamat kantor (tampil di footer)"><textarea id="co-addr" rows={3} maxLength={300} className={inputCls} value={c.address || ""} onChange={set("address")} data-testid="company-address-input" /></Row>
        <div>
          <p className="text-xs text-[#C9B8E8] mb-2">Logo (PNG, JPG, atau WEBP, maks 2 MB; PNG transparan paling bagus)</p>
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={upload} data-testid="company-logo-file" />
            <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="btn-brand rounded-md px-4 py-2 text-xs font-hud inline-flex items-center gap-2" data-testid="company-logo-upload-button">
              <Upload className="h-4 w-4" />{busy ? "MENGUNGGAH..." : "UPLOAD LOGO"}
            </button>
            {c.logo_url && (
              <button type="button" onClick={() => setC({ ...c, logo_url: null })} className="rounded-md px-4 py-2 text-xs font-hud bg-white/5 text-[#FFA8B6] inline-flex items-center gap-2" data-testid="company-logo-remove-button">
                <Trash2 className="h-4 w-4" />PAKAI LOGO BAWAAN
              </button>
            )}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={c.logo_chip !== false} onChange={(e) => setC({ ...c, logo_chip: e.target.checked })} data-testid="company-logo-chip-checkbox" />
          Taruh logo di panel terang (disarankan jika logo berwarna gelap)
        </label>
        <button type="button" onClick={save} className="btn-sunset rounded-md px-6 py-2.5 text-xs font-hud" data-testid="company-save-button">SIMPAN</button>
      </div>
      <div className="space-y-4">
        <div className="hud-panel p-5">
          <p className="text-xs text-[#C9B8E8] mb-3">Pratinjau di latar gelap</p>
          <div className="rounded-lg bg-[#0B0420] p-6 grid place-items-center" data-testid="company-logo-preview"><Logo size="lg" company={c} /></div>
        </div>
        <div className="hud-panel p-5">
          <p className="text-xs text-[#C9B8E8] mb-3">Pratinjau di latar sunset</p>
          <div className="rounded-lg p-6 grid place-items-center" style={{ background: "var(--sunset)" }}><Logo size="md" company={c} /></div>
        </div>
      </div>
    </div>
  );
}
