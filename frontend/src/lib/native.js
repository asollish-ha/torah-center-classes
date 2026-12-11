import { Capacitor, registerPlugin } from "@capacitor/core";

// The Android app wraps this same web UI. These helpers let the UI know when
// it is running inside that wrapper, and talk to its small in-app updater.
export const isNativeApp = () => Capacitor.isNativePlatform();

const AppUpdater = registerPlugin("AppUpdater");

export const REPO = "asollish-ha/torah-center-classes";
export const APK_NAME = "TorahCenterClasses.apk";
export const LATEST_APK_URL = `https://github.com/${REPO}/releases/latest/download/${APK_NAME}`;

export async function installedBuild() {
  if (!isNativeApp()) return null;
  try {
    const info = await AppUpdater.getInfo();
    return { build: Number(info.build) || 0, name: info.name || "" };
  } catch {
    return null;
  }
}

// Looks for a newer published build on GitHub (the repository is public, so
// no sign-in is needed). Returns { build, url, size, notes }.
export async function latestRelease() {
  const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (res.status === 404) throw new Error("No app build has been published yet.");
  if (!res.ok) throw new Error(`GitHub answered ${res.status}. Try again in a minute.`);
  const json = await res.json();
  const build = parseInt(String(json.tag_name || "").split("-").pop(), 10);
  const asset = (json.assets || []).find((a) => a.name === APK_NAME);
  if (!Number.isFinite(build) || !asset) throw new Error("The latest release has no app file.");
  return { build, url: asset.browser_download_url, size: asset.size, published: json.published_at };
}

// Downloads the APK and hands it to Android's installer, which asks the
// person to confirm. `onProgress(done, total)` is called as it downloads.
export async function downloadAndInstall(url, onProgress) {
  const handle = await AppUpdater.addListener("progress", (e) => onProgress?.(e.done, e.total));
  try {
    await AppUpdater.install({ url });
  } finally {
    handle.remove();
  }
}
