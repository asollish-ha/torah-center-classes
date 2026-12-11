import { Thumb } from "./Art";
import { Formats } from "./bits";
import { useApp } from "../ctx";
import { shortDate, durationOf, hasAudio, hasVideo } from "../lib/format";
import { videoThumb, audioArt } from "../lib/api";
import { lastProgress, isSaved } from "../lib/storage";
import { HeartIcon } from "./icons";

// One listing per class. Video and audio are the same row: the video
// thumbnail (or the audio artwork when there is no video) plus a format icon
// for each version that exists.
export default function ClassRow({ item, showSeries = false }) {
  const { open, played, savedIds } = useApp();
  const video = hasVideo(item);
  const audio = hasAudio(item);
  const src = video ? videoThumb(item) || audioArt(item) : audioArt(item);
  const prog = lastProgress(item);
  const dur = durationOf(item, video ? "video" : "audio");
  const frac = prog && prog.duration ? prog.currentTime / prog.duration : 0;
  const done = played.has(item.id);
  return (
    <button
      onClick={() => open(item)}
      className={`w-full flex gap-3.5 py-3 text-left items-center border-b border-line last:border-0 ${done ? "opacity-60" : ""}`}
    >
      <Thumb src={src} label={item.series[0]} duration={dur} progress={frac} className="w-[112px]" radius="rounded-[10px]" compact />
      <div className="min-w-0 flex-1">
        <div className="text-[15.5px] font-semibold leading-[19px] tracking-[-0.018em] line-clamp-2">{item.title}</div>
        <div className="mt-1 flex items-center gap-2 text-[13px] text-ink2">
          <span>{shortDate(item.published_at)}</span>
          <Formats video={video} audio={audio} />
          {isSaved(savedIds, item) && <HeartIcon filled width={13} height={13} className="text-accent" />}
        </div>
        {showSeries && item.series[0] && <div className="mt-0.5 text-[12.5px] text-accent font-semibold truncate">{item.series[0]}</div>}
      </div>
    </button>
  );
}
