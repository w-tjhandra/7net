import * as THREE from "three";

const P = {
  skyTop: ["#3f8fff", "#5a1d9c", "#05021a"],
  skyMid: ["#a8d8ff", "#FF2E93", "#1A0B3B"],
  skyBot: ["#ffe9c4", "#FFC857", "#3b1166"],
  fog: ["#bcdcff", "#ff6b8a", "#1A0B3B"],
  sun: ["#fff7dc", "#FFC857", "#ff2e93"],
  sea: ["#1d76b8", "#6d2a86", "#0a0626"],
  light: ["#ffffff", "#ffb38a", "#7a6cff"],
  ground: ["#3a3550", "#2a1840", "#0c0720"],
  sand: ["#f1d6a0", "#e0a070", "#3a2346"],
};
const cache = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.map((c) => new THREE.Color(c))]));

export function tcol(key, tod, target) {
  const arr = cache[key];
  const i = Math.min(1, Math.floor(Math.max(0, tod)));
  return target.copy(arr[i]).lerp(arr[i + 1], Math.min(1, Math.max(0, tod - i)));
}

// 0 in daylight, 1 at full night
export const nightFactor = (tod) => THREE.MathUtils.smoothstep(tod, 1.2, 1.9);

export function makeCanvasTexture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const glowTexture = () =>
  makeCanvasTexture(128, 128, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.25, "rgba(255,220,150,0.6)");
    grd.addColorStop(1, "rgba(255,120,80,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, w);
  });

// deterministic pseudo random so layout stays stable across renders
export function rng(seed = 7) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
