import { useEffect, useState } from "react";

// Pulls a colour scheme out of a cover image, so each track gets its own look.
// Falls back to a scheme picked from the series name when the image can't be
// read (for example, a host that blocks pixel access).

const cache = new Map();

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}

const FALLBACK_HUES = [215, 190, 255, 160, 18, 335, 42];
function hashHue(key = "") {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return FALLBACK_HUES[h % FALLBACK_HUES.length];
}

function scheme(h, s, mode) {
  const hs = (sat, l, a = 1) => `hsla(${Math.round(h)}, ${Math.round(sat * 100)}%, ${Math.round(l * 100)}%, ${a})`;
  if (mode === "light") {
    return {
      mode,
      bg: `linear-gradient(180deg, ${hs(s * 0.7, 0.9)} 0%, ${hs(s * 0.5, 0.96)} 55%, #ffffff 100%)`,
      solid: hs(s * 0.7, 0.9),
      ink: hs(Math.min(0.55, s), 0.17),
      ink2: hs(Math.min(0.3, s), 0.38),
      accent: hs(Math.min(0.6, s + 0.1), 0.34),
      onAccent: "#ffffff",
      glass: hs(Math.min(0.5, s), 0.34, 0.1),
      button: hs(Math.min(0.6, s + 0.1), 0.3),
      onButton: "#ffffff",
      glow: 0,
      shadow: "rgba(20,30,60,.22)",
    };
  }
  return {
    mode,
    bg: `linear-gradient(180deg, ${hs(s, 0.34)} 0%, ${hs(s * 0.95, 0.17)} 55%, ${hs(s * 0.9, 0.09)} 100%)`,
    solid: hs(s * 0.95, 0.17),
    ink: "#ffffff",
    ink2: "rgba(255,255,255,.66)",
    accent: hs(Math.min(0.75, s + 0.2), 0.86),
    onAccent: hs(s * 0.95, 0.14),
    glass: "rgba(255,255,255,.14)",
    button: "#ffffff",
    onButton: hs(s * 0.95, 0.17),
    glow: 0.5,
    shadow: "rgba(0,0,0,.5)",
  };
}

function analyse(img) {
  const n = 28;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, n, n);
  const d = ctx.getImageData(0, 0, n, n).data;
  let wr = 0, wg = 0, wb = 0, wt = 0, sat = 0;
  for (let i = 0; i < d.length; i += 4) {
    const [, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
    if (l < 0.08 || l > 0.96) continue; // ignore near black / white
    const w = 0.04 + s * s;
    wr += d[i] * w; wg += d[i + 1] * w; wb += d[i + 2] * w; wt += w; sat += s;
  }
  if (!wt) return { h: 215, s: 0.05 };
  const [h, s] = rgbToHsl(wr / wt, wg / wt, wb / wt);
  return { h, s };
}

export function paletteFrom(h, s, mode) {
  // Grey or black-and-white art gets a calm graphite scheme with a warm tint.
  if (s < 0.12) return scheme(38, 0.06, mode);
  return scheme(h, Math.min(0.62, Math.max(0.42, s * 1.25)), mode);
}

export function currentMode() {
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

export function useArtPalette(src, key, mode = "dark") {
  const [base, setBase] = useState(() => cache.get(src) || null);
  useEffect(() => {
    if (!src) { setBase({ h: hashHue(key), s: 0.4 }); return; }
    if (cache.has(src)) { setBase(cache.get(src)); return; }
    let off = false;
    const fallback = { h: hashHue(key), s: 0.4 };
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      let r;
      try { r = analyse(img); } catch { r = fallback; }
      cache.set(src, r);
      if (!off) setBase(r);
    };
    img.onerror = () => { cache.set(src, fallback); if (!off) setBase(fallback); };
    img.src = src;
    return () => { off = true; };
  }, [src, key]);
  const b = base || { h: hashHue(key), s: 0.4 };
  return paletteFrom(b.h, b.s, mode);
}
