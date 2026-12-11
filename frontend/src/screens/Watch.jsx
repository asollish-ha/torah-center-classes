import { useEffect, useRef } from "react";
import { useApp } from "../ctx";
import { Segmented, Tag } from "../ui/bits";
import { BackIcon, TvIcon, WaveIcon, PlayIcon } from "../ui/icons";
import { ActionRow } from "./ClassPage";
import ClassRow from "../ui/ClassRow";
import { formatDate, hasAudio } from "../lib/format";
import { resumeFor, saveProgress, clearProgress, markPlayed } from "../lib/storage";

function loadYouTubeApi(onReady) {
  if (window.YT && window.YT.Player) {
    onReady();
    return;
  }
  if (!document.getElementById("youtube-iframe-api")) {
    const tag = document.createElement("script");
    tag.id = "youtube-iframe-api";
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  }
  const previous = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => {
    previous?.();
    onReady();
  };
}

export default function Watch({ item }) {
  const { back, ensureAudio, openSeries, feed, open, markPlayedId } = useApp();
  const audioOn = hasAudio(item);
  const src = item.sources.find((s) => s.type === "video");
  const holder = useRef(null);
  const player = useRef(null);
  const prog = useRef({ t: 0, d: 0 });

  useEffect(() => {
    if (!src?.id || !src?.embed_url) return;
    let cancelled = false;
    let poll = null;
    prog.current = { t: 0, d: 0 };
    const create = () => {
      if (cancelled || !holder.current || !window.YT?.Player) return;
      // Pick up wherever you were, even if that was in the audio version.
      const saved = resumeFor(item, "video");
      player.current = new window.YT.Player(holder.current, {
        videoId: src.id,
        playerVars: { autoplay: 1, playsinline: 1, origin: window.location.origin, start: saved?.currentTime ? Math.floor(saved.currentTime) : 0 },
        events: {
          onReady: () => {
            prog.current.d = player.current.getDuration() || 0;
          },
          onStateChange: (e) => {
            const S = window.YT.PlayerState;
            if (e.data === S.PLAYING) {
              clearInterval(poll);
              poll = setInterval(() => {
                if (!player.current) return;
                prog.current.t = player.current.getCurrentTime();
                saveProgress(item.id, "video", prog.current.t, prog.current.d);
              }, 5000);
            } else {
              clearInterval(poll);
              poll = null;
            }
            if (e.data === S.PAUSED) saveProgress(item.id, "video", prog.current.t, prog.current.d);
            if (e.data === S.ENDED) {
              clearProgress(item.id, "video");
              markPlayed(item.id);
              markPlayedId(item.id);
            }
          },
        },
      });
    };
    loadYouTubeApi(create);
    return () => {
      cancelled = true;
      clearInterval(poll);
      if (prog.current.t > 0) saveProgress(item.id, "video", prog.current.t, prog.current.d);
      player.current?.destroy?.();
      player.current = null;
    };
  }, [item.id, src?.id, src?.embed_url]);

  const next = (feed?.classes || [])
    .filter((c) => c.id !== item.id && item.series[0] && c.series.includes(item.series[0]))
    .slice(0, 3);

  return (
    <div className="pb-8">
      <div className="relative bg-black md:mx-5 md:mt-4 md:rounded-[18px] overflow-hidden pt-safe">
        <div className="relative w-full aspect-video">
          {src?.embed_url && src?.id ? (
            <div ref={holder} className="absolute inset-0 w-full h-full" />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center text-white/70"><PlayIcon width={34} height={34} /></span>
          )}
        </div>
        <button onClick={back} aria-label="Back" className="absolute left-3 top-[calc(env(safe-area-inset-top)+8px)] w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center md:top-3">
          <BackIcon />
        </button>
      </div>

      <div className="px-5 mt-4">
        {item.series[0] && <Tag onClick={() => openSeries(item.series[0])}>{item.series[0]}</Tag>}
        <h1 className="text-[25px] leading-[29px] font-bold tracking-[-0.035em] mt-2">{item.title}</h1>
        <div className="text-[14px] text-ink2 mt-1">{formatDate(item.published_at)}</div>
      </div>

      {audioOn && (
        <div className="px-5 mt-4">
          <Segmented
            value="video"
            onChange={(v) => v === "audio" && ensureAudio(item, { fromWatch: true })}
            options={[
              { value: "video", label: "Watching", icon: <TvIcon width={17} height={17} /> },
              { value: "audio", label: "Listen instead", icon: <WaveIcon width={17} height={17} /> },
            ]}
            className="h-10 [&>button]:h-[36px] [&>button]:text-[15px]"
          />
          <p className="text-[13px] leading-[17px] text-ink2 mt-2 text-center">Switching keeps your place. Audio keeps playing with the screen off.</p>
        </div>
      )}

      <ActionRow item={item} />

      {next.length > 0 && (
        <div className="px-5 mt-7">
          <h2 className="text-[22px] font-bold tracking-[-0.025em]">More from this series</h2>
          {next.map((c) => (
            <ClassRow key={c.id} item={c} />
          ))}
        </div>
      )}
    </div>
  );
}
