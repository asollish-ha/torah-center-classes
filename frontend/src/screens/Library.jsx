import { useMemo } from "react";
import { useApp } from "../ctx";
import { ClassList } from "./Browse";
import { GearIcon } from "../ui/icons";
import { isSaved, lastProgress } from "../lib/storage";

export default function Library() {
  const { feed, savedIds, played, openSettings } = useApp();
  const saved = useMemo(() => (feed ? feed.classes.filter((c) => isSaved(savedIds, c)) : []), [feed, savedIds]);
  const inProgress = useMemo(() => {
    if (!feed) return [];
    return feed.classes
      .map((c) => ({ c, p: lastProgress(c) }))
      .filter(({ c, p }) => p && p.duration && !played.has(c.id))
      .sort((a, b) => b.p.updatedAt - a.p.updatedAt)
      .map(({ c }) => c);
  }, [feed, played]);

  return (
    <div className="pb-6">
      <header className="px-5 pt-3 flex items-end justify-between">
        <h1 className="text-[34px] leading-[41px] font-bold tracking-[-0.03em]">Library</h1>
        <button onClick={openSettings} aria-label="Settings" className="w-10 h-10 rounded-full bg-fill flex items-center justify-center mb-1">
          <GearIcon width={20} height={20} />
        </button>
      </header>

      {inProgress.length > 0 && (
        <>
          <h2 className="px-5 mt-5 text-[22px] font-bold tracking-[-0.025em]">In progress</h2>
          <ClassList classes={inProgress} grouped={false} />
        </>
      )}

      <h2 className="px-5 mt-6 text-[22px] font-bold tracking-[-0.025em]">Saved</h2>
      <ClassList classes={saved} grouped={false} empty="Tap the heart on any class to keep it here." />
    </div>
  );
}
