import { loadThemePref, saveThemePref } from "./storage";

// "auto" follows the phone's setting; "light" and "dark" are explicit choices.
const mq = typeof window !== "undefined" ? window.matchMedia("(prefers-color-scheme: dark)") : null;

export function resolveTheme(pref) {
  if (pref === "light" || pref === "dark") return pref;
  return mq && mq.matches ? "dark" : "light";
}

export function applyTheme(pref) {
  const theme = resolveTheme(pref);
  document.documentElement.setAttribute("data-theme", theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? "#0a1a28" : "#ffffff");
}

export function initTheme() {
  const pref = loadThemePref();
  applyTheme(pref);
  // Keep Automatic in step if the phone switches while the app is open.
  mq?.addEventListener?.("change", () => applyTheme(loadThemePref()));
  return pref;
}

export function setThemePref(pref) {
  saveThemePref(pref);
  applyTheme(pref);
}
