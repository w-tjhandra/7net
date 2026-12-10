import { useEffect } from "react";
import { SignIn, SignUp } from "@clerk/react";
import { Link } from "react-router-dom";
import { Logo } from "@/components/Logo";

export default function AuthPage({ mode }) {
  useEffect(() => {
    const m = document.createElement("meta");
    m.name = "robots";
    m.content = "noindex, nofollow";
    document.head.appendChild(m);
    return () => { m.remove(); };
  }, []);
  return (
    <div className="min-h-screen bg-[#0B0420] flex flex-col items-center justify-center gap-6 px-4 py-10" data-testid="auth-page">
      <Link to="/" aria-label="Kembali ke beranda"><Logo /></Link>
      <p className="font-hud text-xs text-[#C9B8E8]">PANEL ADMIN · AKSES TERBATAS</p>
      {mode === "in" ? (
        <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" withSignUp forceRedirectUrl="/admin" />
      ) : (
        <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" forceRedirectUrl="/admin" />
      )}
    </div>
  );
}
