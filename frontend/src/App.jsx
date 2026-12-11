import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppCtx } from "./ctx";
import { fetchClasses, soundcloudStreamUrl } from "./lib/api";
import {
  loadSavedIds, saveSavedIds, saveProgress, clearProgress, resumeFor,
  loadAudioRate, saveAudioRate, loadPlayed, markPlayed, allIds, lastProgress,
} from "./lib/storage";
import { TabBar, Sidebar, MiniPlayer } from "./ui/Nav";
import { ShareSheet, Toast } from "./ui/Sheets";
import Home from "./screens/Home";
import Browse from "./screens/Browse";
import Search from "./screens/Search";
import Library from "./screens/Library";
import Settings from "./screens/Settings";
import ClassPage from "./screens/ClassPage";
import Watch from "./screens/Watch";
import Series from "./screens/Series";
import NowPlaying from "./screens/NowPlaying";
import Transcript from "./screens/Transcript";

const RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];
const DEFAULT_BROWSE = { type: "all", topic: null, mood: null, hidePlayed: false, oldestFirst: false };

export default function App() {
  const [tab, setTab] = useState("home");
  // Screens opened on top of a tab: { kind: "class"|"watch"|"series"|"settings", id?, name? }
  const [stack, setStack] = useState([]);
  const [feed, setFeed] = useState(null);
  const [error, setError] = useState(null);
  const [savedIds, setSavedIds] = useState(() => loadSavedIds());
  const [played, setPlayed] = useState(() => loadPlayed());
  const [browse, setBrowse] = useState(DEFAULT_BROWSE);
  const [query, setQuery] = useState("");
  const [audio, setAudio] = useState({ classId: null, playing: false, currentTime: 0, duration: 0 });
  const [rate, setRate] = useState(() => loadAudioRate());
  const [showFull, setShowFull] = useState(false);
  const [transcriptFor, setTranscriptFor] = useState(null);
  const [shareItem, setShareItem] = useState(null);
  const [toast, setToast] = useState(null);
  const [sleepMins, setSleepMins] = useState(0);

  const audioEl = useRef(null);
  const prog = useRef({ t: 0, d: 0 });
  const lastPersist = useRef(0);

  // ---- data ---------------------------------------------------------------
  useEffect(() => {
    fetchClasses()
      .then((data) => {
        const seen = new Set();
        const classes = data.classes.filter((c) => {
          c.alt_ids = c.alt_ids || [];
          if (seen.has(c.id)) return false;
          seen.add(c.id);
          return true;
        });
        setFeed({ ...data, classes });
      })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => saveSavedIds(savedIds), [savedIds]);

  const byId = useMemo(() => {
    const m = new Map();
    for (const c of feed?.classes || []) for (const id of allIds(c)) m.set(id, c);
    return m;
  }, [feed]);
  const audioItem = audio.classId ? byId.get(audio.classId) || null : null;
  const audioSrc = audioItem?.sources.find((s) => s.type === "audio");

  // ---- audio engine ---------------------------------------------------------
  useEffect(() => {
    const el = audioEl.current;
    if (!audioItem || !audioSrc || !el) return;
    let cancelled = false;
    const id = audioItem.id;
    prog.current = { t: 0, d: 0 };
    lastPersist.current = 0;
    const onMeta = () => {
      if (cancelled) return;
      const saved = resumeFor(audioItem, "audio");
      if (saved && saved.currentTime > 0) {
        el.currentTime = saved.currentTime;
        prog.current.t = saved.currentTime;
      }
      prog.current.d = el.duration || 0;
      setAudio((a) => (a.classId === id ? { ...a, currentTime: el.currentTime, duration: el.duration || 0 } : a));
      el.playbackRate = rate;
      el.play().catch(() => {});
    };
    const onTime = () => {
      const t = el.currentTime;
      prog.current.t = t;
      setAudio((a) => (a.classId === id ? { ...a, currentTime: t } : a));
      if (t - lastPersist.current > 5 || t < lastPersist.current) {
        lastPersist.current = t;
        saveProgress(id, "audio", t, prog.current.d);
      }
    };
    const onPlay = () => setAudio((a) => (a.classId === id ? { ...a, playing: true } : a));
    const onPause = () => {
      setAudio((a) => (a.classId === id ? { ...a, playing: false } : a));
      saveProgress(id, "audio", prog.current.t, prog.current.d);
    };
    const onEnded = () => {
      setAudio((a) => (a.classId === id ? { ...a, playing: false, currentTime: a.duration } : a));
      clearProgress(id, "audio");
      markPlayed(id);
      setPlayed(loadPlayed());
    };
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("ended", onEnded);
    el.src = soundcloudStreamUrl(audioSrc.id);
    el.load();
    return () => {
      cancelled = true;
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("ended", onEnded);
      if (prog.current.t > 0) saveProgress(id, "audio", prog.current.t, prog.current.d);
    };
  }, [audioItem?.id, audioSrc?.id]);

  useEffect(() => {
    if (audioEl.current) audioEl.current.playbackRate = rate;
  }, [rate]);

  // Lock-screen / notification controls where the browser supports them.
  useEffect(() => {
    if (!("mediaSession" in navigator) || !audioItem) return;
    const art = audioItem.thumbnail || audioSrc?.thumbnail;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: audioItem.title,
      artist: "Rabbi Ari Sollish",
      album: audioItem.series[0] || "The Torah Center of Atlanta",
      artwork: art ? [{ src: art }] : [],
    });
    const el = () => audioEl.current;
    navigator.mediaSession.setActionHandler("play", () => el()?.play());
    navigator.mediaSession.setActionHandler("pause", () => el()?.pause());
    navigator.mediaSession.setActionHandler("seekbackward", () => skipAudio(-15));
    navigator.mediaSession.setActionHandler("seekforward", () => skipAudio(15));
  }, [audioItem?.id]);

  // Sleep timer: pause after N minutes.
  useEffect(() => {
    if (!sleepMins) return;
    const t = setTimeout(() => {
      audioEl.current?.pause();
      setSleepMins(0);
      setToast("Sleep timer ended. Audio paused.");
    }, sleepMins * 60000);
    return () => clearTimeout(t);
  }, [sleepMins]);

  const togglePlay = () => {
    const el = audioEl.current;
    if (!el) return;
    if (audio.playing) el.pause();
    else el.play().catch(() => {});
  };
  const seekAudio = (t) => {
    const el = audioEl.current;
    if (!el) return;
    const c = Math.min(Math.max(t, 0), audio.duration || el.duration || t);
    el.currentTime = c;
    prog.current.t = c;
    setAudio((a) => ({ ...a, currentTime: c }));
  };
  const skipAudio = (d) => {
    const el = audioEl.current;
    if (el) seekAudio(el.currentTime + d);
  };
  const cycleRate = () => {
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length] || 1;
    setRate(next);
    saveAudioRate(next);
  };

  const startAudio = (item) => {
    const src = item.sources.find((s) => s.type === "audio");
    const saved = resumeFor(item, "audio");
    setAudio({ classId: item.id, playing: true, currentTime: saved?.currentTime || 0, duration: src?.duration_sec || saved?.duration || 0 });
  };
  // "Listen" always ends with this class's audio playing (never toggles it off).
  const ensureAudio = (item) => {
    if (!item.types.includes("audio")) return;
    if (audio.classId === item.id) {
      if (!audio.playing) audioEl.current?.play().catch(() => {});
    } else startAudio(item);
    // Leave the video screen if we came from it.
    setStack((s) => (s.length && s[s.length - 1].kind === "watch" ? [...s.slice(0, -1), { kind: "class", id: item.id }] : s));
    setShowFull(true);
  };
  const playVideo = (item) => {
    audioEl.current?.pause();
    setShowFull(false);
    setStack((s) => [...s.filter((x) => x.kind !== "watch"), { kind: "watch", id: item.id }]);
  };

  // ---- navigation ------------------------------------------------------------
  const push = (e) => setStack((s) => [...s, e]);
  const back = () => setStack((s) => s.slice(0, -1));
  const goTab = (t) => {
    setTab(t);
    setStack([]);
  };
  const open = (item) => {
    // Video-only classes have nothing to choose, so go straight to the player.
    if (item.types.includes("video") && !item.types.includes("audio")) playVideo(item);
    else push({ kind: "class", id: item.id });
  };
  const goBrowse = (f) => {
    setBrowse({ ...DEFAULT_BROWSE, ...f });
    goTab("browse");
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [tab, stack.length]);

  const toggleSaved = (item) =>
    setSavedIds((prev) => {
      const next = new Set(prev);
      const ids = allIds(item);
      if (ids.some((i) => next.has(i))) ids.forEach((i) => next.delete(i));
      else next.add(item.id);
      return next;
    });

  const ctx = {
    feed, error, tab, goTab, goBrowse, browse, setBrowse, query, setQuery, savedIds, toggleSaved, played,
    markPlayedId: () => setPlayed(loadPlayed()),
    open, back, playVideo, ensureAudio, openSeries: (name) => push({ kind: "series", name }),
    openSettings: () => push({ kind: "settings" }),
    audio, audioItem, rate, cycleRate, togglePlay, seekAudio, skipAudio, setShowFull, sleepMins, setSleepMins,
    share: setShareItem,
    openTranscript: setTranscriptFor,
    closeTranscript: () => setTranscriptFor(null),
  };

  const top = stack[stack.length - 1];
  const topItem = top?.id ? byId.get(top.id) : null;
  let body;
  if (top?.kind === "class" && topItem) body = <ClassPage key={topItem.id} item={topItem} />;
  else if (top?.kind === "watch" && topItem) body = <Watch key={topItem.id} item={topItem} />;
  else if (top?.kind === "series") body = <Series name={top.name} />;
  else if (top?.kind === "settings") body = <Settings />;
  else body = { home: <Home />, browse: <Browse />, search: <Search />, library: <Library /> }[tab];

  return (
    <AppCtx.Provider value={ctx}>
      <div className="min-h-full flex bg-bg text-ink">
        <Sidebar />
        <main className={`flex-1 min-w-0 w-full md:max-w-3xl pt-safe ${audioItem ? "pb-[170px] md:pb-28" : "pb-[96px] md:pb-8"}`}>{body}</main>
        <TabBar />
        <audio ref={audioEl} className="hidden" preload="metadata" />
        {audioItem && !showFull && <MiniPlayer />}
        {audioItem && showFull && <NowPlaying />}
        {transcriptFor && <Transcript item={transcriptFor} />}
        {shareItem && <ShareSheet item={shareItem} onClose={() => setShareItem(null)} onToast={setToast} />}
        {toast && <Toast message={toast} onDone={() => setToast(null)} />}
      </div>
    </AppCtx.Provider>
  );
}
