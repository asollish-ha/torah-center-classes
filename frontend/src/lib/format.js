export function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function shortDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function monthLabel(iso) {
  if (!iso) return "Earlier";
  const d = new Date(iso);
  const now = new Date();
  const label = d.toLocaleDateString("en-US", { month: "long" });
  return d.getFullYear() === now.getFullYear() ? label : `${label} ${d.getFullYear()}`;
}

// 3125 -> "52:05", 7325 -> "2:02:05"
export function clock(sec) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const s = Math.floor(sec % 60);
  const m = Math.floor((sec / 60) % 60);
  const h = Math.floor(sec / 3600);
  const mm = h ? String(m).padStart(2, "0") : String(m);
  return `${h ? h + ":" : ""}${mm}:${String(s).padStart(2, "0")}`;
}

export function formatDuration(sec) {
  if (!sec) return null;
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return remM ? `${h}h ${remM}m` : `${h}h`;
}

export function durationOf(item, type) {
  const s = item.sources.find((x) => x.type === type && x.duration_sec);
  return s ? s.duration_sec : null;
}

export function primaryDuration(item) {
  return durationOf(item, "video") || durationOf(item, "audio");
}

export function hasVideo(item) {
  return item.types.includes("video");
}
export function hasAudio(item) {
  return item.types.includes("audio");
}
