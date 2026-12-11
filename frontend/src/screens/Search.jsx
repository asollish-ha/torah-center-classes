import { useMemo, useEffect, useRef } from "react";
import { useApp } from "../ctx";
import { ClassList, filterClasses } from "./Browse";
import { Square } from "../ui/Art";
import { SearchIcon, CloseIcon, ChevronRightIcon } from "../ui/icons";
import { bestArt } from "../lib/api";

export default function Search() {
  const { feed, query, setQuery, played, openSeries } = useApp();
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  const q = query.trim();

  const results = useMemo(() => (feed && q ? filterClasses(feed.classes, { type: "all", query: q }, played) : []), [feed, q, played]);

  const series = useMemo(() => {
    if (!feed || !q) return [];
    const needle = q.toLowerCase();
    const map = new Map();
    for (const c of feed.classes) {
      for (const s of c.series) {
        if (s.toLowerCase().includes(needle)) {
          const e = map.get(s) || { name: s, count: 0, art: bestArt(c) };
          e.count += 1;
          map.set(s, e);
        }
      }
    }
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 3);
  }, [feed, q]);

  return (
    <div className="pb-6">
      <header className="px-5 pt-3">
        <h1 className="text-[34px] leading-[41px] font-bold tracking-[-0.03em]">Search</h1>
      </header>
      <div className="px-5 mt-3">
        <div className="h-[42px] rounded-xl bg-fill flex items-center gap-2 px-3 text-ink2">
          <SearchIcon width={19} height={19} />
          <input
            ref={ref}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Classes, series, topics"
            className="flex-1 bg-transparent outline-none text-[17px] text-ink placeholder:text-ink2"
          />
          {query && (
            <button onClick={() => setQuery("")} aria-label="Clear" className="text-ink3">
              <CloseIcon width={17} height={17} />
            </button>
          )}
        </div>
      </div>

      {!q && <div className="text-center text-ink2 text-[14.5px] py-14 px-8">Search by title, topic, series or anything in the description.</div>}

      {q && series.length > 0 && (
        <div className="px-5 mt-5">
          <h2 className="text-[22px] font-bold tracking-[-0.025em] mb-2.5">Series</h2>
          {series.map((s) => (
            <button key={s.name} onClick={() => openSeries(s.name)} className="w-full flex items-center gap-3.5 p-3 mb-2 rounded-2xl bg-surface text-left">
              <Square src={s.art} label={s.name} size={56} radius={12} />
              <div className="flex-1 min-w-0">
                <div className="text-[16.5px] font-bold tracking-[-0.025em] truncate">{s.name}</div>
                <div className="text-[13.5px] text-ink2">{s.count} classes</div>
              </div>
              <ChevronRightIcon width={18} height={18} className="text-ink3" />
            </button>
          ))}
        </div>
      )}

      {q && (
        <>
          <div className="px-5 mt-5 flex items-baseline justify-between">
            <h2 className="text-[22px] font-bold tracking-[-0.025em]">Classes</h2>
            <span className="text-[14px] text-ink2">{results.length} found</span>
          </div>
          <ClassList classes={results} grouped={false} empty="Nothing matches that search." showSeries />
        </>
      )}
    </div>
  );
}
