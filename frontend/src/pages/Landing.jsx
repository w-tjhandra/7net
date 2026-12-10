import { Suspense, lazy, useEffect, useState } from "react";
import { SiteProvider, useSite } from "@/context/SiteContext";
import { TOD_MODES, detectQuality, world } from "@/lib/world";
import { Navbar } from "@/components/landing/Navbar";
import { Hero } from "@/components/landing/Hero";
import { Packages } from "@/components/landing/Packages";
import { Coverage } from "@/components/landing/Coverage";
import { About } from "@/components/landing/About";
import { Testimonials } from "@/components/landing/Testimonials";
import { Contact } from "@/components/landing/Contact";
import { Footer } from "@/components/landing/Footer";
import { NetworkHud } from "@/components/landing/NetworkHud";
import { WorldControls } from "@/components/landing/WorldControls";
import { NeonCursor } from "@/components/landing/NeonCursor";
import { useWorldInputs } from "@/components/landing/userWorldInputs";

const World = lazy(() => import("@/three/World"));

function Backdrop({ quality }) {
  if (quality === "off") return <div className="backdrop-static" data-testid="static-backdrop" aria-hidden="true" />;
  return (
    <Suspense fallback={<div className="backdrop-static" aria-hidden="true" />}>
      <World quality={quality} />
    </Suspense>
  );
}

function Experience({ quality }) {
  const { todMode } = useSite();
  useWorldInputs();
  useEffect(() => {
    world.quality = quality;
  }, [quality]);
  useEffect(() => {
    world.todOverride = TOD_MODES[todMode];
  }, [todMode]);
  return (
    <>
      <Backdrop quality={quality} />
      <div className="fx-overlay fx-scanlines" aria-hidden="true" />
      <div className="fx-overlay fx-grain" aria-hidden="true" />
      <NeonCursor />
      <Navbar />
      <main className="relative z-10" data-passthrough data-testid="landing-main">
        <Hero />
        <Packages quality={quality} />
        <Coverage />
        <About />
        <Testimonials />
        <Contact />
      </main>
      <Footer />
      <NetworkHud />
      <WorldControls />
    </>
  );
}

export default function Landing() {
  const [quality] = useState(detectQuality);
  useEffect(() => {
    document.title = "Seven.net | Internet Fiber Optik Sat Set - Jawa Timur";
  }, []);
  return (
    <SiteProvider>
      <Experience quality={quality} />
    </SiteProvider>
  );
}
