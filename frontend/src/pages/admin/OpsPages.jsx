import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { errorText } from "@/lib/api";
import { inputCls } from "./ResourceTable";
import { fmtDate, useAdminApi } from "./useAdminApi";

const STATUSES = ["baru", "dihubungi", "selesai", "spam"];

function usePaged(path, params) {
  const api = useAdminApi();
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, page_size: 25 });
  const key = JSON.stringify(params);
  const load = useCallback(() => {
    api("get", path, null, { params: { page, ...JSON.parse(key) } }).then(setData).catch((e) => toast.error(errorText(e)));
  }, [api, path, page, key]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [key]);
  return { data, page, setPage, load };
}

const Pager = ({ page, setPage, data }) => (
  <div className="flex justify-end items-center gap-2 mt-3 text-xs text-[#C9B8E8]">
    <span>Total {data.total}</span>
    <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 rounded bg-white/10 disabled:opacity-40" data-testid="pager-prev">Sebelumnya</button>
    <button type="button" disabled={page * data.page_size >= data.total} onClick={() => setPage(page + 1)} className="px-3 py-1 rounded bg-white/10 disabled:opacity-40" data-testid="pager-next">Berikutnya</button>
  </div>
);

function LeadDialog({ lead, onClose, onSaved, role, staff }) {
  const api = useAdminApi();
  const [f, setF] = useState({ status: lead.status, notes: lead.notes || "", assigned_to: lead.assigned_to || "" });
  const canAssign = role !== "cs";
  const save = async () => {
    const body = { status: f.status, notes: f.notes, ...(canAssign ? { assigned_to: f.assigned_to || null } : {}) };
    try { await api("patch", `/leads/${lead.id}`, body); toast.success("Lead diperbarui"); onSaved(); } catch (e) { toast.error(errorText(e)); }
  };
  const del = async () => {
    if (!window.confirm("Hapus lead ini? (soft delete, dihapus permanen 30 hari)")) return;
    try { await api("delete", `/leads/${lead.id}`); toast.success("Lead dihapus"); onSaved(); } catch (e) { toast.error(errorText(e)); }
  };
  const rows = [["Telepon", lead.phone], ["Email", lead.email], ["Alamat", lead.address], ["Layanan", `${lead.service_interest}${lead.package_name ? " · " + lead.package_name : ""}`],
    ["Pesan", lead.message], ["Persetujuan", `${fmtDate(lead.consent_at)} (${lead.consent_text_version})`], ["Masuk", fmtDate(lead.created_at)]];
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-[#12072B] border-[#FF2E93]/40 text-white max-w-lg max-h-[90vh] overflow-y-auto" data-testid="lead-dialog">
        <DialogHeader><DialogTitle className="font-hud text-sm">{lead.name}</DialogTitle></DialogHeader>
        <dl className="text-sm space-y-1.5">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[110px_1fr] gap-2"><dt className="text-[#C9B8E8]">{k}</dt><dd className="break-words">{v || "-"}</dd></div>)}</dl>
        <div className="space-y-3 pt-2">
          <select className={inputCls} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} data-testid="lead-status-select" aria-label="Status">
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {canAssign && (
            <select className={inputCls} value={f.assigned_to} onChange={(e) => setF({ ...f, assigned_to: e.target.value })} data-testid="lead-assign-select" aria-label="Ditugaskan ke">
              <option value="">Belum ditugaskan</option>
              {staff.map((s) => <option key={s.user_id} value={s.user_id}>{s.email}</option>)}
            </select>
          )}
          <textarea rows={3} placeholder="Catatan internal" maxLength={1000} className={inputCls} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} data-testid="lead-notes-input" />
          <div className="flex gap-2">
            <button type="button" onClick={save} className="btn-sunset flex-1 rounded-md py-2.5 font-hud text-xs" data-testid="lead-save-button">SIMPAN</button>
            {canAssign && <button type="button" onClick={del} className="rounded-md px-4 bg-[#3D0616] text-[#FFA8B6] text-xs font-hud" data-testid="lead-delete-button">HAPUS</button>}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function LeadsPage({ role }) {
  const api = useAdminApi();
  const [status, setStatus] = useState("");
  const { data, page, setPage, load } = usePaged("/leads", status ? { status } : {});
  const [open, setOpen] = useState(null);
  const [staff, setStaff] = useState([]);
  useEffect(() => { api("get", "/staff").then(setStaff).catch(() => {}); }, [api]);
  const exportCsv = async () => {
    try {
      const blob = await api("get", "/export/leads.csv", null, { responseType: "blob" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "leads.csv";
      a.click();
    } catch (e) { toast.error(errorText(e)); }
  };
  return (
    <div className="hud-panel p-4" data-testid="leads-page">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex gap-1">
          {["", ...STATUSES].map((s) => (
            <button key={s || "all"} type="button" onClick={() => setStatus(s)} className={`px-3 py-1.5 rounded-md text-xs font-hud ${status === s ? "bg-[#FF2E93] text-white" : "bg-white/5 text-[#C9B8E8]"}`} data-testid={`leads-filter-${s || "all"}`}>{(s || "semua").toUpperCase()}</button>
          ))}
        </div>
        {role === "owner" && <button type="button" onClick={exportCsv} className="btn-brand rounded-md px-3 py-1.5 text-xs font-hud inline-flex items-center gap-1" data-testid="leads-export-button"><Download className="h-3.5 w-3.5" />EXPORT CSV</button>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-[#C9B8E8] bg-[#1A0B3B]"><th className="px-3 py-2">Tanggal</th><th className="px-3 py-2">Nama</th><th className="px-3 py-2">Telepon</th><th className="px-3 py-2">Layanan</th><th className="px-3 py-2">Status</th></tr></thead>
          <tbody>
            {data.items.map((l) => (
              <tr key={l.id} onClick={() => setOpen(l)} className="border-t border-white/5 cursor-pointer hover:bg-white/5" data-testid={`lead-row-${l.id}`}>
                <td className="px-3 py-2.5 whitespace-nowrap">{fmtDate(l.created_at)}</td><td className="px-3 py-2.5">{l.name}</td><td className="px-3 py-2.5">{l.phone}</td>
                <td className="px-3 py-2.5">{l.service_interest}{l.package_name ? ` · ${l.package_name}` : ""}</td><td className="px-3 py-2.5 font-hud text-xs">{l.status}</td>
              </tr>
            ))}
            {data.items.length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-center text-[#C9B8E8]">Belum ada lead</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={page} setPage={setPage} data={data} />
      {open && <LeadDialog lead={open} role={role} staff={staff} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); load(); }} />}
    </div>
  );
}

export function WaitlistPage() {
  const { data, page, setPage } = usePaged("/waiting-list", {});
  return (
    <div className="hud-panel p-4 overflow-x-auto" data-testid="waitlist-page">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-[#C9B8E8] bg-[#1A0B3B]"><th className="px-3 py-2">Tanggal</th><th className="px-3 py-2">Nama</th><th className="px-3 py-2">Telepon</th><th className="px-3 py-2">Email</th><th className="px-3 py-2">Wilayah</th></tr></thead>
        <tbody>
          {data.items.map((w) => (
            <tr key={w.id} className="border-t border-white/5"><td className="px-3 py-2.5">{fmtDate(w.created_at)}</td><td className="px-3 py-2.5">{w.name}</td><td className="px-3 py-2.5">{w.phone}</td><td className="px-3 py-2.5">{w.email || "-"}</td><td className="px-3 py-2.5">{w.province} · {w.district}</td></tr>
          ))}
          {data.items.length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-center text-[#C9B8E8]">Belum ada data</td></tr>}
        </tbody>
      </table>
      <Pager page={page} setPage={setPage} data={data} />
    </div>
  );
}

export function UsersPage() {
  const api = useAdminApi();
  const [d, setD] = useState({ roles: [], users: [] });
  const load = useCallback(() => api("get", "/users").then(setD).catch((e) => toast.error(errorText(e))), [api]);
  useEffect(() => { load(); }, [load]);
  const change = async (u, role) => {
    try { await api("patch", `/users/${u.user_id}/role`, { role }); toast.success("Role diperbarui"); load(); } catch (e) { toast.error(errorText(e)); }
  };
  return (
    <div className="hud-panel p-4" data-testid="users-page">
      <p className="text-xs text-[#C9B8E8] mb-3">Akun baru otomatis berstatus "pending" (tanpa akses) sampai owner memberi role.</p>
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-[#C9B8E8] bg-[#1A0B3B]"><th className="px-3 py-2">Email</th><th className="px-3 py-2">Login terakhir</th><th className="px-3 py-2">Role</th></tr></thead>
        <tbody>
          {d.users.map((u) => (
            <tr key={u.user_id} className="border-t border-white/5" data-testid={`user-row-${u.user_id}`}>
              <td className="px-3 py-2.5">{u.email}</td><td className="px-3 py-2.5">{fmtDate(u.last_login_at)}</td>
              <td className="px-3 py-2.5"><select className={inputCls} value={u.role} onChange={(e) => change(u, e.target.value)} data-testid={`user-role-select-${u.user_id}`}>{d.roles.map((r) => <option key={r} value={r}>{r}</option>)}</select></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AuditPage() {
  const { data, page, setPage } = usePaged("/audit-logs", {});
  return (
    <div className="hud-panel p-4 overflow-x-auto" data-testid="audit-page">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-[#C9B8E8] bg-[#1A0B3B]"><th className="px-3 py-2">Waktu</th><th className="px-3 py-2">Admin</th><th className="px-3 py-2">Aksi</th><th className="px-3 py-2">Tabel</th><th className="px-3 py-2">Perubahan</th></tr></thead>
        <tbody>
          {data.items.map((a) => (
            <tr key={a.id} className="border-t border-white/5 align-top">
              <td className="px-3 py-2.5 whitespace-nowrap">{fmtDate(a.created_at)}</td><td className="px-3 py-2.5">{a.admin_email}</td><td className="px-3 py-2.5 font-hud text-xs">{a.action}</td><td className="px-3 py-2.5">{a.table_name}</td>
              <td className="px-3 py-2.5"><details><summary className="cursor-pointer text-[#00E5D4] text-xs">lihat</summary><pre className="text-[11px] whitespace-pre-wrap max-w-md">{JSON.stringify(a.diff, null, 1)}</pre></details></td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pager page={page} setPage={setPage} data={data} />
    </div>
  );
}
