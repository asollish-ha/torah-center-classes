import { useEffect, useState } from "react";
import { useApp } from "../ctx";
import { Thumb } from "../ui/Art";
import { Tag } from "../ui/bits";
import { BackIcon, PlayIcon, WaveIcon, HeartIcon, ShareIcon, QuoteIcon, TvIcon, CheckIcon } from "../ui/icons";
import { videoThumb, audioArt, fetchTranscript } from "../lib/api";
import { formatDate, formatDuration, durationOf, hasAudio, hasVideo, clock } from "../lib/format";
import { resumeFor, isSaved } from "../lib/storage";

export function useHasTranscript(item) {
  const [has, setHas] = useState(false);
  useEffect(() => {
    let off = false;
    setHas(false);
    fetchTranscript(item.id)
      .then((t) => !off && setHas(!!(t && t.segments && t.segments.length)))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [item.id]);
  return has;
}

export function ActionRow({ item }) {
  const { savedIds, toggleSaved, share, openTranscript } = useApp();
  const has = useHasTranscript(item);
  const saved = isSaved(savedIds, item);
  const Act = ({ onClick, label, children, on }) => (
    <button onClick={onClick} className="flex flex-col items-center gap-1.5 text-[12px] text-ink2 w-[72px]">
      <span className={`w-12 h-12 rounded-full bg-fill flex items-center justify-center ${on ? "text-accent" : "text-primary"}`}>{children}</span>
      {label}
    </button>
  );
  return (
    <div className="flex justify-around px-5 mt-5">
      <Act onClick={() => toggleSaved(item)} label={saved ? "Saved" : "Save"} on={saved}>
        <HeartIcon filled={saved} />
      </Act>
      {has && (
        <Act onClick={() => openTranscript(item)} label="Transcript">
          <QuoteIcon />
        </Act>
      )}
      <Act onClick={() => share(item)} label="Share">
        <ShareIcon />
      </Act>
    </div>
  );
}

export default function ClassPage({ item }) {
  const { back, playVideo, ensureAudio, openSeries, audio, audioItem } = useApp();
  const video = hasVideo(item);
  const audioOn = hasAudio(item);
  const vp = resumeFor(item, "video");
  const ap = resumeFor(item, "audio");
  const prog = vp || ap;
  const frac = prog && prog.duration ? prog.currentTime / prog.duration : 0;
  const playingThis = audioItem && audioItem.id === item.id && audio.playing;
  const vd = durationOf(item, "video");
  const ad = durationOf(item, "audio");
  const src = video ? videoThumb(item) || audioArt(item) : audioArt(item);

  return (
    <div className="pb-8">
      <div className="relative md:px-5 md:pt-4">
        <Thumb src={src} label={item.series[0]} radius="rounded-none md:rounded-[18px]" className="w-full" />
        <button onClick={back} aria-label="Back" className="absolute left-4 top-[calc(env(safe-area-inset-top)+12px)] md:top-8 md:left-9 w-10 h-10 rounded-full bg-bg text-ink shadow flex items-center justify-center">
          <BackIcon />
        </button>
      </div>

      <div className="px-5 mt-5">
        {item.series[0] && <Tag onClick={() => openSeries(item.series[0])}>{item.series[0]}</Tag>}
        <h1 className="text-[27px] leading-[31px] font-bold tracking-[-0.035em] mt-2.5">{item.title}</h1>
        <div className="text-[14.5px] text-ink2 mt-1.5">Rabbi Ari Sollish, {formatDate(item.published_at)}</div>
      </div>

      <div className="px-5 mt-4 flex gap-2.5">
        {video && (
          <button onClick={() => playVideo(item)} className="flex-1 h-[54px] rounded-[14px] bg-primary text-onprimary font-bold text-[17px] flex items-center justify-center gap-2.5">
            <PlayIcon width={19} height={19} />
            <span>Watch{vd ? <span className="font-medium text-[13px] opacity-75 ml-2">{formatDuration(vd)}</span> : null}</span>
          </button>
        )}
        {audioOn && (
          <button onClick={() => ensureAudio(item)} className="flex-1 h-[54px] rounded-[14px] bg-tint text-accent font-bold text-[17px] flex items-center justify-center gap-2.5">
            <WaveIcon width={20} height={20} />
            <span>{playingThis ? "Playing" : "Listen"}{ad ? <span className="font-medium text-[13px] opacity-80 ml-2">{formatDuration(ad)}</span> : null}</span>
          </button>
        )}
      </div>

      {prog && frac > 0 && (
        <div className="px-5 mt-3 flex items-center gap-2.5">
          <div className="flex-1 h-1 rounded bg-fill overflow-hidden"><i className="block h-full bg-accent" style={{ width: `${frac * 100}%` }} /></div>
          <span className="text-[13px] text-ink2 whitespace-nowrap">
            {video && audioOn ? `Resume at ${clock(prog.currentTime)} in either format` : `Resume at ${clock(prog.currentTime)}`}
          </span>
        </div>
      )}

      <ActionRow item={item} />

      <p className="px-5 mt-5 text-[16.5px] leading-[23px] text-ink2 whitespace-pre-line" style={{ color: "var(--ink)", opacity: 0.85 }}>
        {item.description || "No description available."}
      </p>
    </div>
  );
}
