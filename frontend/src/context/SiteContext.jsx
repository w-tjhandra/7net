import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  COVERAGE,
  PACKAGES,
  SITE_SETTINGS,
  TESTIMONIALS,
} from "@/data/siteData";

const SiteContext = createContext(null);

export function SiteProvider({ children }) {
  const [selected, setSelected] = useState({ v: "", t: 0 });
  const selectService = (v) => setSelected({ v, t: Date.now() });
  const [todMode, setTodMode] = useState("auto");
  const [photo, setPhoto] = useState(false);
  const [audioOn, setAudioOn] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("photo-mode", photo);
  }, [photo]);

  const value = useMemo(
    () => ({
      settings: SITE_SETTINGS,
      packages: PACKAGES,
      coverage: COVERAGE,
      testimonials: TESTIMONIALS,
      selected,
      selectService,
      todMode,
      setTodMode,
      photo,
      setPhoto,
      audioOn,
      setAudioOn,
    }),
    [selected, todMode, photo, audioOn],
  );
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
