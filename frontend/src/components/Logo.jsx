import { useEffect, useState } from "react";
import { assetUrl, getPublicSettings } from "@/lib/api";

export function useCompany() {
  const [company, setCompany] = useState(null);
  useEffect(() => {
    let alive = true;
    const load = () => getPublicSettings().then((s) => alive && setCompany(s.company || {}));
    load();
    window.addEventListener("company-updated", load);
    return () => { alive = false; window.removeEventListener("company-updated", load); };
  }, []);
  return company;
}

const HEIGHT = { lg: "h-14", md: "h-10", sm: "h-8" };

export const Logo = ({ className = "", size = "md", company: override }) => {
  const fetched = useCompany();
  const company = override || fetched || {};
  const h = HEIGHT[size] || HEIGHT.md;
  const name = company.brand_name || "Seven.net";
  const chip = company.logo_chip !== false;
  const wrap = chip ? "rounded-lg bg-white/95 px-2.5 py-1 shadow-[0_0_18px_rgba(255,255,255,0.35)]" : "drop-shadow-[0_0_6px_rgba(255,255,255,0.75)]";
  if (company.logo_url)
    return (
      <span data-testid="brand-logo" className={`inline-flex items-center ${wrap} ${h} ${className}`}>
        <img src={assetUrl(company.logo_url)} alt={name} className="h-full w-auto object-contain" />
      </span>
    );
  return (
    <span data-testid="brand-logo" className={`inline-flex items-center ${wrap} ${h} ${className}`}>
      <img src="/brand/sevennet-logo.png" alt={name} className="h-full w-auto object-contain" />
    </span>
  );
};
