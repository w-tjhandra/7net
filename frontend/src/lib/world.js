// Mutable state shared between DOM UI and the 3D scene (read every frame, no re-render).
export const world = {
  progress: 0,
  tod: 1,
  todOverride: null,
  mouse: { x: 0, y: 0 },
  flare: 0,
  heliRoll: 0,
  mottoIndex: 0,
  fireworks: 0,
  quality: "high",
};

export const TOD_MODES = { auto: null, siang: 0, senja: 1, malam: 2 };

export const MOTTO = ["Sat set.", "Wat wet.", "Das des.", "Dengan Seven.net"];

export function detectQuality() {
  if (typeof window === "undefined") return "off";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let gl = false;
  try {
    const c = document.createElement("canvas");
    gl = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch (e) {
    gl = false;
  }
  if (!gl || reduce) return "off";
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  return coarse || weak ? "low" : "high";
}
