const SAVED_IDS_KEY = "torah-center-saved-ids";
const PROGRESS_KEY = "torah-center-progress";
const AUDIO_RATE_KEY = "torah-center-audio-rate";
const PLAYED_KEY = "torah-center-played";
const THEME_KEY = "torah-center-theme";

// Below this many seconds in, there's nothing worth resuming — treat it the
// same as never having started.
const PROGRESS_MIN_SEC = 5;
// Within this many seconds of the end, treat playback as finished rather
// than saving a "resume" point a few seconds from the end.
const PROGRESS_END_BUFFER_SEC = 15;

export function loadSavedIds() {
  try {
    const raw = localStorage.getItem(SAVED_IDS_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw));
  } catch {
    return new Set();
  }
}

export function saveSavedIds(ids) {
  try {
    localStorage.setItem(SAVED_IDS_KEY, JSON.stringify([...ids]));
  } catch {
    // localStorage unavailable (private browsing, quota) — saved state just won't persist
  }
}

function loadProgressMap() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveProgressMap(map) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
  } catch {
    // localStorage unavailable — progress just won't persist
  }
}

// A class can have independent audio and video progress (e.g. partway
// through watching, separately partway through listening), so position is
// keyed by classId + format rather than just classId.
function progressKey(classId, type) {
  return `${classId}:${type}`;
}

// Returns { currentTime, duration } for the given class+format, or null if
// there's no saved position to resume (never started, or already finished).
export function loadProgress(classId, type) {
  const map = loadProgressMap();
  return map[progressKey(classId, type)] || null;
}

// Records how far into a class/format the user got, so coming back to it
// later — even after closing the app — resumes from there instead of the
// beginning. Near-start positions are ignored (nothing to resume) and
// near-end positions are treated as finished (see clearProgress) rather than
// saved as a resume point a few seconds from the end.
export function saveProgress(classId, type, currentTime, duration) {
  if (!currentTime || currentTime < PROGRESS_MIN_SEC) return;
  if (duration && currentTime > duration - PROGRESS_END_BUFFER_SEC) {
    clearProgress(classId, type);
    return;
  }
  const map = loadProgressMap();
  map[progressKey(classId, type)] = { currentTime, duration, updatedAt: Date.now() };
  saveProgressMap(map);
}

export function clearProgress(classId, type) {
  const map = loadProgressMap();
  delete map[progressKey(classId, type)];
  saveProgressMap(map);
}

// Playback speed is a global listening preference (not per-class, unlike
// progress) — someone who prefers 1.5x wants that for every class, not just
// the one they set it on.
export function loadAudioRate() {
  try {
    const raw = localStorage.getItem(AUDIO_RATE_KEY);
    const rate = raw ? parseFloat(raw) : 1;
    return Number.isFinite(rate) && rate > 0 ? rate : 1;
  } catch {
    return 1;
  }
}

export function saveAudioRate(rate) {
  try {
    localStorage.setItem(AUDIO_RATE_KEY, String(rate));
  } catch {
    // localStorage unavailable — rate preference just won't persist
  }
}

// ---- One class, two formats -------------------------------------------------
// A merged listing can carry the ids of the original separate entries
// (`alt_ids`, e.g. the old SoundCloud-only id), so anything the user saved or
// played before the listings were merged still resolves.
export function allIds(item) {
  return [item.id, ...(item.alt_ids || [])];
}

// Where to resume `type` for this class. Falls back to the other format's
// position so switching Watch <-> Listen keeps your place, which is the point
// of having one listing.
export function resumeFor(item, type) {
  const ids = allIds(item);
  const other = type === "audio" ? "video" : "audio";
  let best = null;
  for (const id of ids) {
    for (const t of [type, other]) {
      const p = loadProgress(id, t);
      if (p && (!best || (t === type && best.t !== type) || (t === best.t && p.updatedAt > best.p.updatedAt))) {
        best = { p, t };
      }
    }
  }
  return best ? best.p : null;
}

// Most recent saved position in either format, with which format it was.
export function lastProgress(item) {
  let best = null;
  for (const id of allIds(item)) {
    for (const t of ["video", "audio"]) {
      const p = loadProgress(id, t);
      if (p && (!best || p.updatedAt > best.updatedAt)) best = { ...p, type: t };
    }
  }
  return best;
}

export function isSaved(savedIds, item) {
  return allIds(item).some((id) => savedIds.has(id));
}

export function loadPlayed() {
  try {
    return new Set(JSON.parse(localStorage.getItem(PLAYED_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

export function markPlayed(classId) {
  const set = loadPlayed();
  set.add(classId);
  try {
    localStorage.setItem(PLAYED_KEY, JSON.stringify([...set]));
  } catch {
    // ignore
  }
}

export function loadThemePref() {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "auto";
  } catch {
    return "auto";
  }
}

export function saveThemePref(v) {
  try {
    localStorage.setItem(THEME_KEY, v);
  } catch {
    // ignore
  }
}
