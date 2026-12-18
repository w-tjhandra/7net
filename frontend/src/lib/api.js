import { SITE_SETTINGS } from "@/data/siteData";

const FORM_ENDPOINT = (process.env.REACT_APP_FORM_ENDPOINT || "").trim();

export const getPublicSettings = () => Promise.resolve(SITE_SETTINGS);

export const assetUrl = (path) => path || null;

export const formatIDR = (n) =>
  n == null ? "Hubungi Kami" : `Rp ${Number(n).toLocaleString("id-ID")}`;

export const errorText = (e, fallback = "Terjadi kesalahan. Coba lagi ya.") => {
  if (typeof e === "string") return e;
  if (typeof e?.message === "string" && e.message) return e.message;
  return fallback;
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
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export async function submitStaticForm({ kind, payload, summaryLines, contact }) {
  const summary = summaryLines.filter(Boolean).join("\n");

  if (FORM_ENDPOINT) {
    const res = await fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ kind, ...payload }),
    });
    if (!res.ok) {
      throw new Error("Gagal mengirim pesan ke layanan formulir. Coba lagi ya.");
    }
    return {
      ok: true,
      mode: "endpoint",
      summary,
      message:
        kind === "waiting-list"
          ? "Kamu sudah masuk waiting list! Kami kabari begitu jaringan sampai."
          : "Pesan berhasil dikirim! Tim kami akan segera menghubungi Anda.",
    };
  }

  const waDigits = (contact?.whatsapp || "").replace(/\D/g, "");
  if (waDigits.length >= 8) {
    const url = `https://wa.me/${waDigits}?text=${encodeURIComponent(summary)}`;
    return {
      ok: true,
      mode: "whatsapp",
      url,
      summary,
      message:
        kind === "waiting-list"
          ? "Data waiting list siap dikirim! Lanjutkan lewat WhatsApp agar langsung diterima tim kami."
          : "Permintaan siap dikirim! Lanjutkan lewat WhatsApp agar langsung diterima tim kami.",
    };
  }

  if (contact?.email && contact.email.includes("@")) {
    const subject =
      kind === "waiting-list"
        ? "Pendaftaran Waiting List Seven.net"
        : "Permintaan Layanan Seven.net";
    const url = `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summary)}`;
    return {
      ok: true,
      mode: "email",
      url,
      summary,
      message:
        kind === "waiting-list"
          ? "Data waiting list siap dikirim! Lanjutkan lewat email ke tim kami."
          : "Permintaan siap dikirim! Lanjutkan lewat email ke tim kami.",
    };
  }

  return {
    ok: true,
    mode: "static",
    summary,
    message:
      kind === "waiting-list"
        ? "Data waiting list tercatat di halaman ini! Hubungi tim kami atau atur nomor WhatsApp/endpoint formulir untuk pengiriman langsung."
        : "Permintaan tercatat di halaman ini! Hubungi tim kami atau atur nomor WhatsApp/endpoint formulir untuk pengiriman langsung.",
  };
}
