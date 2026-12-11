import { useState, useEffect } from "react";
import { useApp } from "../ctx";
import { Square } from "../ui/Art";
import { ChevronDownIcon, PauseIcon, PlayIcon, Back15Icon, Fwd15Icon, GaugeIcon, MoonIcon, QuoteIcon, TvIcon, HeartIcon, ShareIcon } from "../ui/icons";
import { audioArt, fetchTranscript } from "../lib/api";
import { clock, hasVideo } from "../lib/format";
import { isSaved } from "../lib/storage";
import { useArtPalette, currentMode } from "../lib/palette";

const SLEEP = [0, 15, 30, 45, 60];

// Always dark, like a music player, whichever theme the rest of the app uses.
export default function NowPlaying() {
  const { audioItem: item, audio, rate, cycleRate, togglePlay, seekAudio, skipAudio, setShowFull, savedIds, toggleSaved, share, playVideo, openTranscript, sleepMins, setSleepMins } = useApp();
  const [hasT, setHasT] = useState(false);
  useEffect(() => {
    let off = false;
    fetchTranscript(item.id).then((t) => !off && setHasT(!!(t && t.segments?.length))).catch(() => {});
    return () => {
      off = true;
    };
  }, [item.id]);
  const saved = isSaved(savedIds, item);
  const art = audioArt(item);
  const P = useArtPalette(art, item.series[0], currentMode());
  const glass = "h-[50px] rounded-[14px] flex flex-col items-center justify-center gap-[3px] text-[11.5px] font-semibold flex-1";
  const glassStyle = { background: P.glass };
  const round = "w-10 h-10 rounded-full flex items-center justify-center";
  return (
    <div className="fixed inset-0 z-50 flex flex-col animate-[slide-up_0.22s_ease-out] pt-safe pb-safe overflow-hidden" style={{ background: P.bg, color: P.ink }}>
      {P.glow > 0 && art && <img src={art} alt="" aria-hidden className="absolute -top-20 -left-20 w-[calc(100%+160px)] h-[60%] object-cover pointer-events-none" style={{ filter: "blur(70px) saturate(1.5)", opacity: P.glow }} />}
      <div className="relative flex items-center justify-between px-5 pt-3">
        <button onClick={() => setShowFull(false)} aria-label="Close player" className={round} style={glassStyle}><ChevronDownIcon /></button>
        <div className="flex gap-2">
          <button onClick={() => toggleSaved(item)} aria-label="Save" className={round} style={{ ...glassStyle, color: saved ? P.accent : undefined }}><HeartIcon filled={saved} /></button>
          <button onClick={() => share(item)} aria-label="Share" className={round} style={glassStyle}><ShareIcon /></button>
        </div>
      </div>

      <div className="relative flex-1 flex items-center justify-center px-8 pt-3 pb-6 min-h-0" style={{ containerType: "size" }}>
        <Square src={art} label={item.series[0]} size="min(100cqw, 100cqh)" radius={20} />
      </div>

      <div className="relative px-8">
        <div className="text-[23px] leading-[27px] font-bold tracking-[-0.03em] line-clamp-2">{item.title}</div>
        <div className="text-[17px] mt-0.5 truncate" style={{ color: P.ink2 }}>{item.series[0] || "Rabbi Ari Sollish"}</div>
        <div className="mt-5">
          <input
            type="range"
            min={0}
            max={audio.duration || 0}
            step={1}
            value={Math.min(audio.currentTime, audio.duration || 0)}
            onChange={(e) => seekAudio(Number(e.target.value))}
            aria-label="Seek"
            className="w-full h-5"
            style={{ accentColor: P.accent }}
          />
          <div className="flex justify-between text-[12.5px] -mt-0.5" style={{ color: P.ink2 }}>
            <span>{clock(audio.currentTime)}</span>
            <span>-{clock(Math.max(0, audio.duration - audio.currentTime))}</span>
          </div>
        </div>
        <div className="flex items-center justify-center gap-11 mt-3">
          <button onClick={() => skipAudio(-15)} aria-label="Back 15 seconds"><Back15Icon width={42} height={42} /></button>
          <button onClick={togglePlay} aria-label={audio.playing ? "Pause" : "Play"} className="w-[76px] h-[76px] rounded-full flex items-center justify-center" style={{ background: P.button, color: P.onButton }}>
            {audio.playing ? <PauseIcon width={34} height={34} /> : <PlayIcon width={34} height={34} />}
          </button>
          <button onClick={() => skipAudio(15)} aria-label="Forward 15 seconds"><Fwd15Icon width={42} height={42} /></button>
        </div>
      </div>

      <div className="relative flex gap-2.5 px-6 mt-6 mb-5">
        <button onClick={cycleRate} className={glass} style={glassStyle}><GaugeIcon width={19} height={19} />{rate}×</button>
        <button onClick={() => setSleepMins((m) => SLEEP[(SLEEP.indexOf(m) + 1) % SLEEP.length])} className={glass} style={glassStyle}>
          <MoonIcon width={19} height={19} />{sleepMins ? `${sleepMins} min` : "Sleep"}
        </button>
        {hasT && <button onClick={() => openTranscript(item)} className={glass} style={glassStyle}><QuoteIcon width={19} height={19} />Transcript</button>}
        {hasVideo(item) && (
          <button onClick={() => { setShowFull(false); playVideo(item); }} className="h-[50px] rounded-[14px] flex items-center justify-center gap-2 text-[14.5px] font-bold flex-[1.4]" style={{ background: P.accent, color: P.onAccent }}>
            <TvIcon width={18} height={18} /> Watch
          </button>
        )}
      </div>
    </div>
  );
}
