import { useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Show, UserButton } from "@clerk/react";
import {
  Building2,
  ClipboardList,
  Clock3,
  Inbox,
  LayoutDashboard,
  Map,
  MessageSquareQuote,
  Package,
  Settings,
  UsersRound,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { errorText } from "@/lib/api";
import { CompanyPage } from "./CompanyPage";
import { useAdminApi } from "./useAdminApi";
import { CoveragePage, Dashboard, PackagesPage, SettingsPage, TestimonialsPage } from "./ContentPage";
import { AuditPage, LeadsPage, UsersPage, WaitlistPage } from "./OpsPages";

const STAFF = ["owner", "admin", "cs"];
const CONTENT = ["owner", "admin"];
const NAV = [
  ["", "Dashboard", STAFF, "Ringkasan", LayoutDashboard],
  ["leads", "Permintaan layanan", STAFF, "Operasional", Inbox],
  ["waiting-list", "Daftar tunggu", STAFF, "Operasional", Clock3],
  ["packages", "Paket internet", CONTENT, "Konten situs", Package],
  ["coverage", "Wilayah layanan", CONTENT, "Konten situs", Map],
  ["testimonials", "Testimoni", CONTENT, "Konten situs", MessageSquareQuote],
  ["settings", "Pengaturan situs", CONTENT, "Konfigurasi", Settings],
  ["company", "Profil perusahaan", CONTENT, "Konfigurasi", Building2],
  ["users", "Akses admin", ["owner"], "Keamanan", UsersRound],
  ["audit", "Riwayat aktivitas", ["owner"], "Keamanan", ClipboardList],
];

function Shell() {
  const api = useAdminApi();
  const location = useLocation();
  const [me, setMe] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api("get", "/me").then(setMe).catch((e) => setErr(errorText(e))); }, [api]);
  if (err) return <p className="p-8 text-[#FFA8B6]" data-testid="admin-error">{err}</p>;
  if (!me) return <p className="p-8 text-[#C9B8E8]">Memuat panel...</p>;
  if (!STAFF.includes(me.role))
    return (
      <div className="min-h-screen grid place-items-center p-6 text-center" data-testid="admin-pending">
        <div className="hud-panel p-8 max-w-md">
          <p className="font-hud text-sm text-[#FFC857] mb-2">MENUNGGU PERSETUJUAN</p>
          <p className="text-[#ECE4FF]">Akun {me.email} belum punya akses. Minta owner untuk memberi role di menu Kelola Admin.</p>
          <div className="mt-4 flex justify-center"><UserButton /></div>
        </div>
      </div>
    );
  const nav = NAV.filter(([, , roles]) => roles.includes(me.role));
  const activePath = location.pathname.replace(/^\/admin\/?/, "").split("/")[0];
  const currentPage = nav.find(([path]) => path === activePath) || nav[0];
  const navGroups = [...new Set(nav.map(([, , , group]) => group))];
  const allow = (roles, el) => (roles.includes(me.role) ? el : <Navigate to="/admin" replace />);
  return (
    <div className="min-h-screen md:grid md:grid-cols-[260px_1fr]">
      <aside className="border-b md:border-b-0 md:border-r border-white/10 bg-[#12072B] p-4 md:sticky md:top-0 md:h-screen md:overflow-y-auto">
        <div className="flex items-center justify-between md:block"><Logo size="sm" /><div className="md:mt-4 md:hidden"><UserButton /></div></div>
        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5" data-testid="admin-role">
          <p className="truncate text-xs text-[#ECE4FF]">{me.email}</p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#00E5D4]">{me.role}</p>
        </div>
        <nav className="mt-4 flex gap-2 overflow-x-auto pb-1 md:mt-8 md:flex-col md:overflow-visible" aria-label="Menu admin">
          {navGroups.map((group) => (
            <div key={group} className="flex shrink-0 gap-1 md:flex-col md:gap-1.5">
              <p className="hidden px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8F81A8] md:block">{group}</p>
              {nav.filter((item) => item[3] === group).map(([p, l, , , Icon]) => (
                <NavLink key={p} to={`/admin/${p}`} end={p === ""} data-testid={`admin-nav-${p || "dashboard"}`}
                  className={({ isActive }) => `flex min-h-10 items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition-colors ${isActive ? "bg-[#0B55DB]/20 text-white ring-1 ring-inset ring-[#4D8BFF]/30" : "text-[#C9B8E8] hover:bg-white/5 hover:text-white"}`}>
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {l}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="mt-8 hidden md:block"><UserButton /></div>
      </aside>
      <main className="min-w-0 p-4 sm:p-6 lg:p-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-5">
          <div>
            <p className="font-hud text-[10px] uppercase tracking-[0.16em] text-[#00E5D4]">Seven.net · Ruang kerja</p>
            <h1 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">{currentPage?.[1] || "Dashboard"}</h1>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-[#C9B8E8]">
            <span className="h-2 w-2 rounded-full bg-[#00E5D4]" aria-hidden="true" />
            Akses {me.role}
          </span>
        </header>
        <Routes>
          <Route index element={<Dashboard role={me.role} />} />
          <Route path="leads" element={<LeadsPage role={me.role} />} />
          <Route path="waiting-list" element={<WaitlistPage />} />
          <Route path="packages" element={allow(CONTENT, <PackagesPage />)} />
          <Route path="coverage" element={allow(CONTENT, <CoveragePage />)} />
          <Route path="testimonials" element={allow(CONTENT, <TestimonialsPage />)} />
          <Route path="settings" element={allow(CONTENT, <SettingsPage />)} />
          <Route path="company" element={allow(CONTENT, <CompanyPage />)} />
          <Route path="users" element={allow(["owner"], <UsersPage />)} />
          <Route path="audit" element={allow(["owner"], <AuditPage />)} />
        </Routes>
      </main>
    </div>
  );
}

export default function AdminApp() {
  useEffect(() => {
    const m = document.createElement("meta");
    m.name = "robots";
    m.content = "noindex, nofollow";
    document.head.appendChild(m);
    document.title = "Admin | Seven.net";
    return () => { m.remove(); };
  }, []);
  return (
    <div className="min-h-screen bg-[#0B0420] text-white" data-testid="admin-app">
      <Show when="signed-in"><Shell /></Show>
      <Show when="signed-out"><Navigate to="/sign-in" replace /></Show>
    </div>
  );
}
