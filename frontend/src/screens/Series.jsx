import { useMemo, useState } from "react";
import { useApp } from "../ctx";
import { Square } from "../ui/Art";
import { Tag } from "../ui/bits";
import { BackIcon, PlayIcon, SortIcon } from "../ui/icons";
import { ClassList } from "./Browse";
import { bestArt } from "../lib/api";
import { formatDuration, primaryDuration } from "../lib/format";
import { lastProgress } from "../lib/storage";

export default function Series({ name }) {
  const { feed, back, open, played } = useApp();
  const [oldestFirst, setOldestFirst] = useState(false);
  const classes = useMemo(() => (feed ? feed.classes.filter((c) => c.series.includes(name)) : []), [feed, name]);
  const ordered = useMemo(() => (oldestFirst ? [...classes].reverse() : classes), [classes, oldestFirst]);
  const art = classes[0] ? bestArt(classes[0]) : null;
  const playedCount = classes.filter((c) => played.has(c.id)).length;
  const total = classes.reduce((s, c) => s + (primaryDuration(c) || 0), 0);

  // "Continue" goes to whatever you were partway through; otherwise to the
  // oldest class you haven't played (series are meant to be taken in order).
  const target = useMemo(() => {
    const prog = classes.map((c) => ({ c, p: lastProgress(c) })).filter((x) => x.p && !played.has(x.c.id));
    if (prog.length) return prog.sort((a, b) => b.p.updatedAt - a.p.updatedAt)[0].c;
    const unplayed = [...classes].reverse().find((c) => !played.has(c.id));
    return unplayed || classes[classes.length - 1];
  }, [classes, played]);

  return (
    <div className="pb-8">
      <header className="px-5 pt-3 flex items-center justify-between">
        <button onClick={back} aria-label="Back" className="w-10 h-10 rounded-full bg-fill flex items-center justify-center"><BackIcon /></button>
      </header>
      <div className="px-5 mt-4 flex gap-4 items-end">
        <Square src={art} label={name} size={128} radius={16} />
        <div className="min-w-0">
          <Tag>Series</Tag>
          <h1 className="text-[22px] leading-[26px] font-bold tracking-[-0.03em] mt-2">{name}</h1>
        </div>
      </div>
      <div className="px-5 mt-3 text-[14.5px] text-ink2">
        {classes.length} classes{total ? `, ${formatDuration(total)} in all` : ""}
      </div>
      {target && (
        <div className="px-5 mt-3.5">
          <button onClick={() => open(target)} className="w-full h-[50px] rounded-[14px] bg-primary text-onprimary font-bold text-[16.5px] flex items-center justify-center gap-2.5">
            <PlayIcon width={18} height={18} />
            {lastProgress(target) ? "Continue" : "Start"}: {target.title.length > 26 ? target.title.slice(0, 25) + "…" : target.title}
          </button>
        </div>
      )}
      {classes.length > 1 && (
        <div className="px-5 mt-4">
          <div className="flex justify-between text-[13px] font-semibold text-ink2 mb-1.5"><span>{playedCount} of {classes.length} played</span></div>
          <div className="h-[5px] rounded bg-fill overflow-hidden"><i className="block h-full bg-accent" style={{ width: `${(playedCount / classes.length) * 100}%` }} /></div>
        </div>
      )}
      <div className="px-5 mt-4">
        <button onClick={() => setOldestFirst((v) => !v)} className="flex items-center gap-1.5 text-[15px] font-semibold text-accent">
          <SortIcon width={16} height={16} />
          {oldestFirst ? "Oldest first" : "Newest first"}
        </button>
      </div>
      <ClassList classes={ordered} grouped={false} />
    </div>
  );
}
