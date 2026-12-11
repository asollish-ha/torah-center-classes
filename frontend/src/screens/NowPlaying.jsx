import { useState, useEffect } from "react";
import { useApp } from "../ctx";
import { Square } from "../ui/Art";
import { ChevronDownIcon, PauseIcon, PlayIcon, Back15Icon, Fwd15Icon, GaugeIcon, MoonIcon, QuoteIcon, TvIcon, HeartIcon, ShareIcon } from "../ui/icons";
import { audioArt, fetchTranscript } from "../lib/api";
import { clock, hasVideo } from "../lib/format";
import { isSaved } from "../lib/storage";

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
  const glass = "h-[50px] rounded-[14px] bg-white/10 text-white flex flex-col items-center justify-center gap-[3px] text-[11.5px] font-semibold flex-1";
  return (
    <div className="fixed inset-0 z-50 bg-deep text-white flex flex-col animate-[slide-up_0.22s_ease-out] pt-safe pb-safe" data-theme="dark">
      <div className="flex items-center justify-between px-5 pt-3">
        <button onClick={() => setShowFull(false)} aria-label="Close player" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"><ChevronDownIcon /></button>
        <div className="flex gap-2">
          <button onClick={() => toggleSaved(item)} aria-label="Save" className={`w-10 h-10 rounded-full bg-white/10 flex items-center justify-center ${saved ? "text-[#5CC9D6]" : ""}`}><HeartIcon filled={saved} /></button>
          <button onClick={() => share(item)} aria-label="Share" className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center"><ShareIcon /></button>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-8 min-h-0">
        <Square src={audioArt(item)} label={item.series[0]} size="min(78vw, 42vh)" radius={20} />
      </div>

      <div className="px-8">
        <div className="text-[23px] leading-[27px] font-bold tracking-[-0.03em] line-clamp-2">{item.title}</div>
        <div className="text-[17px] text-white/60 mt-0.5 truncate">{item.series[0] || "Rabbi Ari Sollish"}</div>
        <div className="mt-5">
          <input
            type="range"
            min={0}
            max={audio.duration || 0}
            step={1}
            value={Math.min(audio.currentTime, audio.duration || 0)}
            onChange={(e) => seekAudio(Number(e.target.value))}
            aria-label="Seek"
            className="w-full accent-[#5CC9D6] h-5"
          />
          <div className="flex justify-between text-[12.5px] text-white/60 -mt-0.5">
            <span>{clock(audio.currentTime)}</span>
            <span>-{clock(Math.max(0, audio.duration - audio.currentTime))}</span>
          </div>
        </div>
        <div className="flex items-center justify-center gap-11 mt-3">
          <button onClick={() => skipAudio(-15)} aria-label="Back 15 seconds"><Back15Icon width={42} height={42} /></button>
          <button onClick={togglePlay} aria-label={audio.playing ? "Pause" : "Play"} className="w-[76px] h-[76px] rounded-full bg-white text-deep flex items-center justify-center">
            {audio.playing ? <PauseIcon width={34} height={34} /> : <PlayIcon width={34} height={34} />}
          </button>
          <button onClick={() => skipAudio(15)} aria-label="Forward 15 seconds"><Fwd15Icon width={42} height={42} /></button>
        </div>
      </div>

      <div className="flex gap-2.5 px-6 mt-6 mb-5">
        <button onClick={cycleRate} className={glass}><GaugeIcon width={19} height={19} />{rate}×</button>
        <button onClick={() => setSleepMins((m) => SLEEP[(SLEEP.indexOf(m) + 1) % SLEEP.length])} className={glass}>
          <MoonIcon width={19} height={19} />{sleepMins ? `${sleepMins} min` : "Sleep"}
        </button>
        {hasT && <button onClick={() => openTranscript(item)} className={glass}><QuoteIcon width={19} height={19} />Transcript</button>}
        {hasVideo(item) && (
          <button onClick={() => { setShowFull(false); playVideo(item); }} className="h-[50px] rounded-[14px] bg-[#5CC9D6] text-deep flex items-center justify-center gap-2 text-[14.5px] font-bold flex-[1.4]">
            <TvIcon width={18} height={18} /> Watch
          </button>
        )}
      </div>
    </div>
  );
}
