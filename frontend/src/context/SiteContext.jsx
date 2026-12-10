import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getPublicSettings, pub } from "@/lib/api";

const SiteContext = createContext(null);

export function SiteProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [packages, setPackages] = useState([]);
  const [coverage, setCoverage] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [selected, setSelected] = useState({ v: "", t: 0 });
  const selectService = (v) => setSelected({ v, t: Date.now() });
  const [todMode, setTodMode] = useState("auto");
  const [photo, setPhoto] = useState(false);
  const [audioOn, setAudioOn] = useState(false);

  useEffect(() => {
    getPublicSettings().then(setSettings);
    pub.get("/packages").then((r) => setPackages(r.data)).catch(() => {});
    pub.get("/coverage").then((r) => setCoverage(r.data)).catch(() => {});
    pub.get("/testimonials").then((r) => setTestimonials(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    document.body.classList.toggle("photo-mode", photo);
  }, [photo]);

  const value = useMemo(
    () => ({ settings, packages, coverage, testimonials, selected, selectService, todMode, setTodMode,
      photo, setPhoto, audioOn, setAudioOn }),
    [settings, packages, coverage, testimonials, selected, todMode, photo, audioOn] // eslint-disable-line react-hooks/exhaustive-deps
  );
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);

