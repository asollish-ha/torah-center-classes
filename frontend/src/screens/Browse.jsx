import { useMemo } from "react";
import { useApp } from "../ctx";
import ClassRow from "../ui/ClassRow";
import { Segmented, Chip, Toggle } from "../ui/bits";
import { TvIcon, WaveIcon, CloseIcon, SortIcon } from "../ui/icons";
import { monthLabel } from "../lib/format";
import { subjectColor } from "../lib/subjects";

export function filterClasses(classes, { type, topic, mood, hidePlayed, query, series }, played) {
  let out = classes;
  if (type !== "all") out = out.filter((c) => c.types.includes(type));
  if (topic) out = out.filter((c) => c.topics.includes(topic));
  if (series) out = out.filter((c) => c.series.includes(series));
  if (mood) out = out.filter((c) => c.moods.includes(mood));
  if (hidePlayed) out = out.filter((c) => !played.has(c.id));
  if (query && query.trim()) {
    const needle = query.trim().toLowerCase();
    out = out.filter(
      (c) =>
        c.title.toLowerCase().includes(needle) ||
        (c.description || "").toLowerCase().includes(needle) ||
        c.series.some((s) => s.toLowerCase().includes(needle))
    );
  }
  return out;
}

export function ClassList({ classes, empty, showSeries, grouped = true }) {
  const groups = useMemo(() => {
    if (!grouped) return [{ label: null, items: classes }];
    const out = [];
    for (const c of classes) {
      const label = monthLabel(c.published_at);
      const last = out[out.length - 1];
      if (last && last.label === label) last.items.push(c);
      else out.push({ label, items: [c] });
    }
    return out;
  }, [classes, grouped]);

  if (!classes.length) return <div className="text-center text-ink2 text-[14.5px] py-14 px-8">{empty || "No classes found."}</div>;
  return (
    <div className="px-5">
      {groups.map((g) => (
        <div key={g.label || "all"}>
          {g.label && <div className="text-[20px] font-bold tracking-[-0.025em] mt-5 mb-0.5">{g.label}</div>}
          {g.items.map((c) => (
            <ClassRow key={c.id} item={c} showSeries={showSeries} />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function Browse() {
  const { feed, error, browse, setBrowse, played } = useApp();
  const topics = feed?.topics || [];
  const filtered = useMemo(() => {
    if (!feed) return [];
    const list = filterClasses(feed.classes, browse, played);
    return browse.oldestFirst ? [...list].reverse() : list;
  }, [feed, browse, played]);

  return (
    <div className="pb-6">
      <header className="px-5 pt-3">
        <h1 className="text-[34px] leading-[41px] font-bold tracking-[-0.03em]">Browse</h1>
      </header>

      <div className="px-5 mt-3">
        <Segmented
          value={browse.type}
          onChange={(type) => setBrowse((b) => ({ ...b, type }))}
          options={[
            { value: "all", label: "All" },
            { value: "video", label: "Watch", icon: <TvIcon width={15} height={15} /> },
            { value: "audio", label: "Listen", icon: <WaveIcon width={15} height={15} /> },
          ]}
        />
      </div>

      {!browse.topic && !browse.mood && (
        <div className="px-5 mt-5">
          <h2 className="text-[22px] font-bold tracking-[-0.03em]">Subjects</h2>
          <div className="grid grid-cols-2 gap-3 mt-3">
            {topics.map((t) => [t, feed.classes.filter((x) => x.topics.includes(t)).length]).filter(([, n]) => n > 0).map(([t, n]) => {
              const [c] = subjectColor(t);
              return (
                <button key={t} onClick={() => setBrowse((b) => ({ ...b, topic: t }))} className="relative h-[92px] rounded-[20px] p-3.5 text-left text-white overflow-hidden" style={{ background: c }}>
                  <div className="text-[20px] font-extrabold tracking-[-0.03em] leading-tight">{t}</div>
                  <div className="absolute left-3.5 bottom-3 text-[12.5px] font-semibold opacity-85">{n} classes</div>
                  <WaveIcon width={78} height={78} className="absolute -right-3 -bottom-4 opacity-25" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {browse.topic && (() => {
        const [c] = subjectColor(browse.topic);
        const n = filtered.length;
        return (
          <div className="px-5 mt-4">
            <div className="relative h-[130px] rounded-[24px] text-white overflow-hidden p-5" style={{ background: c }}>
              <button onClick={() => setBrowse((b) => ({ ...b, topic: null }))} className="flex items-center gap-1 text-[13px] font-semibold opacity-90"><CloseIcon width={14} height={14} />All subjects</button>
              <div className="absolute left-5 bottom-4 text-[30px] font-extrabold tracking-[-0.035em]">{browse.topic}</div>
              <div className="absolute right-5 top-5 text-[12.5px] font-semibold opacity-85">{n} classes</div>
              <WaveIcon width={150} height={150} className="absolute -right-6 -bottom-8 opacity-20" />
            </div>
          </div>
        );
      })()}

      {browse.mood && (
        <div className="px-5 mt-3 flex items-center gap-2 text-[13px] text-ink2">
          Showing
          <button
            onClick={() => setBrowse((b) => ({ ...b, mood: null }))}
            className="flex items-center gap-1.5 pl-3 pr-2 h-7 rounded-full bg-tint text-accent font-semibold"
          >
            {browse.mood}
            <CloseIcon width={13} height={13} />
          </button>
        </div>
      )}

      <div className="px-5 mt-3.5 flex items-center justify-between">
        <button
          onClick={() => setBrowse((b) => ({ ...b, oldestFirst: !b.oldestFirst }))}
          className="flex items-center gap-1.5 text-[15px] font-semibold text-accent"
        >
          <SortIcon width={16} height={16} />
          {browse.oldestFirst ? "Oldest first" : "Newest first"}
        </button>
        <label className="flex items-center gap-2.5 text-[14.5px] text-ink2">
          Hide played
          <Toggle on={browse.hidePlayed} onChange={(v) => setBrowse((b) => ({ ...b, hidePlayed: v }))} />
        </label>
      </div>

      {error && <div className="text-center text-[13px] text-red-500 py-4 px-5">Couldn't load classes: {error}</div>}
      {feed?.stale && <div className="text-center text-[12px] text-ink3 mt-3">Showing a saved copy. Live refresh is temporarily unavailable.</div>}
      {!feed && !error && <div className="text-center text-ink2 text-[14px] py-16">Loading classes…</div>}
      {feed && <ClassList classes={filtered} grouped={!browse.oldestFirst || true} />}
    </div>
  );
}
