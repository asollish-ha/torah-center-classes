import { useEffect, useRef, useState } from "react";
import { useApp } from "../ctx";
import { fetchTranscript } from "../lib/api";
import { ChevronDownIcon } from "../ui/icons";
import { Square } from "../ui/Art";
import { audioArt } from "../lib/api";
import { useArtPalette, currentMode } from "../lib/palette";

function activeIndex(segs, t) {
  let lo = 0, hi = segs.length - 1, r = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (segs[mid].start <= t) { r = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return r;
}

// Big, lyrics-style lines. The current line is bright; tap any line to jump there.
export default function Transcript({ item }) {
  const { audioItem, audio, seekAudio, ensureAudio, closeTranscript } = useApp();
  const [segs, setSegs] = useState(null);
  const activeRef = useRef(null);
  const P = useArtPalette(audioArt(item), item.series[0], currentMode());
  const live = audioItem && audioItem.id === item.id;
  useEffect(() => {
    fetchTranscript(item.id).then((t) => setSegs(t?.segments || [])).catch(() => setSegs([]));
  }, [item.id]);
  const idx = segs && live ? activeIndex(segs, audio.currentTime) : -1;
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [idx]);
  return (
    <div className="fixed inset-0 z-[60] flex flex-col pt-safe pb-safe animate-[fade-in_0.18s_ease-out]" style={{ background: P.bg, color: P.ink }}>
      <div className="flex items-center gap-3 px-5 pt-3 pb-2">
        <Square src={audioArt(item)} label={item.series[0]} size={48} radius={9} />
        <div className="flex-1 min-w-0">
          <div className="font-bold text-[16px] truncate">{item.title}</div>
          <div className="text-[13.5px] truncate" style={{ color: P.ink2 }}>{item.series[0]}</div>
        </div>
        <button onClick={closeTranscript} aria-label="Close" className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: P.glass }}><ChevronDownIcon /></button>
      </div>
      <div className="flex-1 overflow-y-auto px-7 py-6 no-scrollbar" style={{ WebkitMaskImage: "linear-gradient(180deg,transparent 0,#000 6%,#000 92%,transparent 100%)" }}>
        {!segs && <div style={{ color: P.ink2 }}>Loading…</div>}
        {segs && !segs.length && <div style={{ color: P.ink2 }}>No transcript for this class yet.</div>}
        {segs && segs.map((s, i) => (
          <button
            key={i}
            ref={i === idx ? activeRef : null}
            onClick={() => (live ? seekAudio(s.start) : (ensureAudio(item), setTimeout(() => seekAudio(s.start), 600)))}
            className="block text-left w-full text-[28px] leading-[34px] font-extrabold tracking-[-0.03em] mb-3"
            style={{ color: P.ink, opacity: i === idx ? 1 : 0.4 }}
          >
            {s.text}
          </button>
        ))}
      </div>
    </div>
  );
}
