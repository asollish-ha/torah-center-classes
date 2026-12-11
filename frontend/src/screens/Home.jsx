import { useMemo } from "react";
import { useApp } from "../ctx";
import { Thumb } from "../ui/Art";
import { Section, Chip, Formats } from "../ui/bits";
import { PlayIcon, WaveIcon, TvIcon, GearIcon } from "../ui/icons";
import { videoThumb, audioArt } from "../lib/api";
import { shortDate, durationOf, hasAudio, hasVideo, clock } from "../lib/format";
import { lastProgress } from "../lib/storage";

function greetingDate() {
  return new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function ContinueCard({ item, prog }) {
  const { open, playVideo, ensureAudio } = useApp();
  const video = hasVideo(item);
  const audio = hasAudio(item);
  const src = video ? videoThumb(item) || audioArt(item) : audioArt(item);
  const left = prog.duration ? Math.max(0, prog.duration - prog.currentTime) : 0;
  const resumeAsVideo = prog.type === "video" ? video : !audio;
  return (
    <div className="px-5 mt-4">
      <div className="relative cursor-pointer" onClick={() => open(item)}>
        <Thumb src={src} label={item.series[0]} progress={prog.duration ? prog.currentTime / prog.duration : 0} radius="rounded-[16px]" />
        <span className="absolute left-3 top-3 px-2.5 py-1 rounded-[7px] bg-[rgba(6,25,40,.72)] text-white text-[12.5px] font-semibold">Continue</span>
      </div>
      <div className="mt-3 text-[20px] font-bold leading-6 tracking-[-0.03em]">{item.title}</div>
      <div className="mt-1 text-[13.5px] text-ink2">
        {left ? `${clock(left)} left at ${clock(prog.currentTime)}` : `Resume at ${clock(prog.currentTime)}`}
      </div>
      <div className="mt-3 flex gap-2.5">
        <button
          onClick={() => (resumeAsVideo ? playVideo(item) : ensureAudio(item))}
          className="flex-[1.2] h-[46px] rounded-[14px] bg-primary text-onprimary font-bold text-[16px] flex items-center justify-center gap-2.5"
        >
          <PlayIcon width={17} height={17} /> Resume
        </button>
        {video && audio && (
          <button
            onClick={() => (resumeAsVideo ? ensureAudio(item) : playVideo(item))}
            className="flex-1 h-[46px] rounded-[14px] bg-tint text-accent font-bold text-[16px] flex items-center justify-center gap-2"
          >
            {resumeAsVideo ? <WaveIcon width={18} height={18} /> : <TvIcon width={18} height={18} />}
            {resumeAsVideo ? "Listen instead" : "Watch instead"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Home() {
  const { feed, open, goBrowse, openSettings, played } = useApp();
  const classes = feed?.classes || [];

  const cont = useMemo(() => {
    let best = null;
    for (const c of classes) {
      if (played.has(c.id)) continue;
      const p = lastProgress(c);
      if (p && p.duration && (!best || p.updatedAt > best.p.updatedAt)) best = { c, p };
    }
    return best;
  }, [classes, played]);

  const recent = useMemo(() => classes.slice(0, 8), [classes]);

  const topicRows = useMemo(() => {
    const topics = feed?.topics || [];
    return topics
      .map((t) => ({ name: t, count: classes.filter((c) => c.topics.includes(t)).length }))
      .filter((t) => t.count > 0);
  }, [feed, classes]);

  const moods = feed?.moods || [];

  return (
    <div className="pb-6">
      <header className="px-5 pt-3 flex items-end justify-between">
        <div>
          <div className="text-[14.5px] font-semibold text-ink2">{greetingDate()}</div>
          <h1 className="text-[34px] leading-[41px] font-bold tracking-[-0.03em]">Home</h1>
        </div>
        <button onClick={openSettings} aria-label="Settings" className="w-10 h-10 rounded-full bg-fill text-ink flex items-center justify-center mb-1">
          <GearIcon width={20} height={20} />
        </button>
      </header>

      {cont && <ContinueCard item={cont.c} prog={{ ...cont.p }} />}

      <Section title="New this week" action="See all" onAction={() => goBrowse({})}>
        <div className="flex items-start gap-3.5 px-5 pt-3.5 overflow-x-auto no-scrollbar">
          {recent.map((c) => (
            <button key={c.id} onClick={() => open(c)} className="w-[262px] shrink-0 text-left">
              <Thumb src={videoThumb(c) || audioArt(c)} label={c.series[0]} duration={durationOf(c, hasVideo(c) ? "video" : "audio")} radius="rounded-[14px]" />
              <div className="mt-2.5 text-[16px] font-semibold leading-5 tracking-[-0.02em] line-clamp-2">{c.title}</div>
              <div className="mt-1 text-[13px] text-ink2 flex items-center gap-2">
                {shortDate(c.published_at)}
                <Formats video={hasVideo(c)} audio={hasAudio(c)} />
              </div>
            </button>
          ))}
        </div>
      </Section>

      {moods.length > 0 && (
        <Section title="What do you need today?">
          <div className="flex gap-2.5 px-5 pt-3.5 overflow-x-auto no-scrollbar">
            {moods.map((m) => (
              <Chip key={m} onClick={() => goBrowse({ mood: m })}>
                {m}
              </Chip>
            ))}
          </div>
        </Section>
      )}

      {topicRows.length > 0 && (
        <Section title="Topics" action="See all" onAction={() => goBrowse({})}>
          <div className="grid grid-cols-2 gap-2.5 px-5 pt-3.5">
            {topicRows.map((t, i) => (
              <button
                key={t.name}
                onClick={() => goBrowse({ topic: t.name })}
                className="h-16 rounded-[14px] bg-surface text-left px-4 flex flex-col justify-center border-l-4"
                style={{ borderLeftColor: ["#06314F", "#1B6B94", "#094873", "#067A89"][i % 4] }}
              >
                <span className="text-[16.5px] font-bold tracking-[-0.02em]">{t.name}</span>
                <span className="text-[13px] text-ink2">{t.count} classes</span>
              </button>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
