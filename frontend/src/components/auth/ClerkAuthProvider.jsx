import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import { dark } from "@clerk/ui/themes";

const appearance = {
  theme: dark,
  captcha: { theme: "dark" },
  variables: {
    colorPrimary: "#FF2E93",
    colorPrimaryForeground: "#ffffff",
    colorBackground: "#12072B",
    colorForeground: "#F6F2FF",
    colorInput: "#1A0B3B",
    colorInputForeground: "#F6F2FF",
    colorBorder: "#341E5C",
    fontFamily: "Inter, sans-serif",
    borderRadius: "10px",
  },
};

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

export default function ClerkAuthProvider({ children }) {
  const navigate = useNavigate();
  const [config, setConfig] = useState(null);
  const [unavailable, setUnavailable] = useState("");

  useEffect(() => {
    let cancelled = false;
    const load = async (attempt = 0) => {
      try {
        const response = await fetch(`${BACKEND_URL}/api/clerk/config`);
        if (!response.ok) throw new Error(`Clerk config returned HTTP ${response.status}`);
        const cfg = await response.json();
        if (cancelled) return;
        if (!cfg.enabled) {
          setUnavailable("Clerk belum dikonfigurasi. Isi CLERK_PUBLISHABLE_KEY dan CLERK_SECRET_KEY di backend/.env.");
          return;
        }
        setConfig(cfg);
        return;
      } catch {
        if (cancelled) return;
        if (attempt >= 20) {
          setUnavailable("Backend autentikasi tidak dapat dijangkau. Coba muat ulang halaman.");
          return;
        }
        setTimeout(() => load(attempt + 1), 1500);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  if (unavailable) {
    return (
      <div className="min-h-screen bg-[#0B0420] px-6 py-16 text-center text-[#F6F2FF]" role="alert">
        <p className="font-hud text-sm text-[#FFC857]">PANEL ADMIN BELUM TERSEDIA</p>
        <p className="mx-auto mt-3 max-w-xl text-sm text-[#C9B8E8]">{unavailable}</p>
        <a className="mt-6 inline-block text-[#00E5D4] underline" href="/">Kembali ke beranda</a>
      </div>
    );
  }
  if (!config) return null;
  return (
    <ClerkProvider
      publishableKey={config.publishable_key}
      proxyUrl={config.proxy_url || undefined}
      appearance={appearance}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
      afterSignOutUrl="/"
    >
      {children}
    </ClerkProvider>
  );
}
