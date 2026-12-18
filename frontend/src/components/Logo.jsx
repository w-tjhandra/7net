import { SITE_SETTINGS } from "@/data/siteData";
import { assetUrl } from "@/lib/api";

export function useCompany() {
  return SITE_SETTINGS.company;
}

const HEIGHT = { lg: "h-14", md: "h-10", sm: "h-8" };

export const Logo = ({ className = "", size = "md", company: override }) => {
  const company = override || SITE_SETTINGS.company || {};
  const h = HEIGHT[size] || HEIGHT.md;
  const name = company.brand_name || "Seven.net";
  const chip = company.logo_chip !== false;
  const wrap = chip
    ? "rounded-lg bg-white/95 px-2.5 py-1 shadow-[0_0_18px_rgba(255,255,255,0.35)]"
    : "drop-shadow-[0_0_6px_rgba(255,255,255,0.75)]";
  if (company.logo_url) {
    return (
      <span data-testid="brand-logo" className={`inline-flex items-center ${wrap} ${h} ${className}`}>
        <img src={assetUrl(company.logo_url)} alt={name} className="h-full w-auto object-contain" />
      </span>
    );
  }
  return (
    <span data-testid="brand-logo" className={`inline-flex items-center ${wrap} ${h} ${className}`}>
      <img src="/brand/sevennet-logo.png" alt={name} className="h-full w-auto object-contain" />
    </span>
  );
};
