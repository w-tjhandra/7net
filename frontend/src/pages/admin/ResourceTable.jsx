import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { errorText } from "@/lib/api";
import { useAdminApi } from "./useAdminApi";

export const inputCls = "w-full rounded-md bg-[#0B0420] border border-white/15 px-3 py-2 text-sm text-white";

const blank = (fields) => Object.fromEntries(fields.map((f) => [f.key, f.default ?? (f.type === "bool" ? false : f.type === "list" ? [] : "")]));

function FieldInput({ f, value, onChange }) {
  const id = `fld-${f.key}`;
  if (f.type === "bool")
    return <label className="flex items-center gap-2 text-sm"><input id={id} type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} data-testid={`field-${f.key}`} />{f.label}</label>;
  let input;
  if (f.type === "select")
    input = <select id={id} className={inputCls} value={value ?? ""} onChange={(e) => onChange(e.target.value)} data-testid={`field-${f.key}`}>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
  else if (f.type === "textarea" || f.type === "list")
    input = <textarea id={id} rows={4} className={inputCls} value={f.type === "list" ? (value || []).join("\n") : value} onChange={(e) => onChange(f.type === "list" ? e.target.value.split("\n") : e.target.value)} data-testid={`field-${f.key}`} />;
  else
    input = <input id={id} type={f.type === "number" ? "number" : "text"} className={inputCls} value={value ?? ""} onChange={(e) => onChange(e.target.value)} data-testid={`field-${f.key}`} />;
  return <div><label htmlFor={id} className="block text-xs text-[#C9B8E8] mb-1">{f.label}{f.type === "list" && " (satu per baris)"}</label>{input}</div>;
}

export function ResourceTable({ path, title, fields, columns, parent, onSelect, selectedId, render = {} }) {
  const api = useAdminApi();
  const [data, setData] = useState({ items: [], total: 0 });
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState(null);
  const pageSize = 50;
  const load = useCallback(() => {
    api("get", `/${path}`, null, { params: { page, page_size: pageSize, ...(parent ? { parent: parent.value } : {}) } })
      .then(setData).catch((e) => toast.error(errorText(e)));
  }, [api, path, page, parent]);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    const body = { ...edit.values };
    fields.forEach((f) => {
      if (f.type === "number") body[f.key] = body[f.key] === "" || body[f.key] == null ? null : Number(body[f.key]);
      if (f.type === "list") body[f.key] = (body[f.key] || []).map((s) => s.trim()).filter(Boolean);
    });
    if (parent) body[parent.key] = parent.value;
    try {
      await api(edit.id ? "put" : "post", edit.id ? `/${path}/${edit.id}` : `/${path}`, body);
      toast.success("Tersimpan");
      setEdit(null);
      load();
    } catch (e) {
      toast.error(errorText(e));
    }
  };
  const remove = async (item) => {
    if (!window.confirm(`Hapus "${item.name}"?`)) return;
    try {
      await api("delete", `/${path}/${item.id}`);
      toast.success("Dihapus");
      load();
    } catch (e) {
      toast.error(errorText(e));
    }
  };
  const pick = (item) => Object.fromEntries(fields.map((f) => [f.key, item[f.key] ?? blank([f])[f.key]]));

  return (
    <div className="hud-panel p-4" data-testid={`resource-${path}`}>
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-hud text-sm text-white">{title} <span className="text-[#C9B8E8]">({data.total})</span></h2>
        <button type="button" onClick={() => setEdit({ id: null, values: blank(fields) })} className="btn-sunset rounded-md px-3 py-1.5 text-xs font-hud inline-flex items-center gap-1" data-testid={`${path}-add-button`}><Plus className="h-3.5 w-3.5" />TAMBAH</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-[#C9B8E8] bg-[#1A0B3B]">{columns.map(([k, l]) => <th key={k} className="px-3 py-2 font-medium">{l}</th>)}<th className="px-3 py-2" /></tr></thead>
          <tbody>
            {data.items.map((it) => (
              <tr key={it.id} onClick={() => onSelect?.(it)} className={`border-t border-white/5 ${onSelect ? "cursor-pointer hover:bg-white/5" : ""} ${selectedId === it.id ? "bg-[#FF2E93]/15" : ""}`} data-testid={`${path}-row-${it.id}`}>
                {columns.map(([k]) => <td key={k} className="px-3 py-2.5 text-white">{render[k] ? render[k](it) : String(it[k] ?? "-")}{k === "name" && it.is_placeholder && <span className="ml-2 rounded bg-[#3D2B03] text-[#FFC857] px-1.5 py-0.5 text-[10px] font-hud">CONTOH</span>}</td>)}
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  <button type="button" onClick={(e) => { e.stopPropagation(); setEdit({ id: it.id, values: pick(it) }); }} className="p-1.5 text-[#C9B8E8] hover:text-white" aria-label="Edit" data-testid={`${path}-edit-${it.id}`}><Pencil className="h-4 w-4" /></button>
                  <button type="button" onClick={(e) => { e.stopPropagation(); remove(it); }} className="p-1.5 text-[#C9B8E8] hover:text-[#FF4466]" aria-label="Hapus" data-testid={`${path}-delete-${it.id}`}><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
            {data.items.length === 0 && <tr><td colSpan={columns.length + 1} className="px-3 py-6 text-center text-[#C9B8E8]">Belum ada data</td></tr>}
          </tbody>
        </table>
      </div>
      {data.total > pageSize && (
        <div className="flex justify-end gap-2 mt-3 text-xs">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1 rounded bg-white/10 disabled:opacity-40">Sebelumnya</button>
          <button type="button" disabled={page * pageSize >= data.total} onClick={() => setPage(page + 1)} className="px-3 py-1 rounded bg-white/10 disabled:opacity-40">Berikutnya</button>
        </div>
      )}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="bg-[#12072B] border-[#FF2E93]/40 text-white max-w-lg max-h-[90vh] overflow-y-auto" data-testid={`${path}-dialog`}>
          <DialogHeader><DialogTitle className="font-hud text-sm">{edit?.id ? "Edit" : "Tambah"} {title}</DialogTitle></DialogHeader>
          {edit && (
            <div className="space-y-3">
              {fields.map((f) => <FieldInput key={f.key} f={f} value={edit.values[f.key]} onChange={(v) => setEdit({ ...edit, values: { ...edit.values, [f.key]: v } })} />)}
              <button type="button" onClick={save} className="btn-sunset w-full rounded-md py-2.5 font-hud text-xs" data-testid={`${path}-save-button`}>SIMPAN</button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
