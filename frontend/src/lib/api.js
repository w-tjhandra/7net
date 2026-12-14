import axios from "axios";

const resolveBackendUrl = () => {
  const configured = (process.env.REACT_APP_BACKEND_URL || "").replace(/\/+$/, "");
  if (!configured) return "";
  if (typeof window !== "undefined") {
    const isLocalBackend = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured);
    const isLocalPage = /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
    if (isLocalBackend && !isLocalPage) return "";
  }
  return configured;
};

export const BACKEND_URL = resolveBackendUrl();
export const API = `${BACKEND_URL}/api`;
export const pub = axios.create({ baseURL: `${API}/public` });

let settingsPromise = null;
export const getPublicSettings = (fresh = false) => {
  if (!settingsPromise || fresh) settingsPromise = pub.get("/settings").then((r) => r.data).catch(() => ({}));
  return settingsPromise;
};
export const assetUrl = (path) => (path ? `${BACKEND_URL}${path}` : null);

export const formatIDR = (n) =>
  n == null ? "Hubungi Kami" : `Rp ${Number(n).toLocaleString("id-ID")}`;

export const errorText = (e, fallback = "Terjadi kesalahan. Coba lagi ya.") => {
  const d = e?.response?.data?.detail;
  return typeof d === "string" ? d : fallback;
};

export const scrollToId = (id) => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
};

export const STATUS_LABEL = { aktif: "Aktif", ftth: "FTTH", segera: "Segera" };
export const STATUS_COLOR = {
  aktif: "bg-[#033830] text-[#00E5D4] border-[#00E5D4]/40",
  ftth: "bg-[#07204A] text-[#7fb0ff] border-[#4DA1FF]/40",
  segera: "bg-[#3D2B03] text-[#FFC857] border-[#FFC857]/40",
};

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
