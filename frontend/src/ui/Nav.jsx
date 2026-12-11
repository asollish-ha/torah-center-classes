import { HomeIcon, BrowseIcon, LibraryIcon, SearchIcon, PauseIcon, PlayIcon, Fwd15Icon } from "./icons";
import { Thumb } from "./Art";
import { useApp } from "../ctx";
import { bestArt, audioArt } from "../lib/api";
import { useArtPalette } from "../lib/palette";
import { clock } from "../lib/format";

const TABS = [
  { id: "home", label: "Home", Icon: HomeIcon },
  { id: "browse", label: "Browse", Icon: BrowseIcon },
  { id: "library", label: "Library", Icon: LibraryIcon },
  { id: "search", label: "Search", Icon: SearchIcon },
];

export function TabBar() {
  const { tab, goTab } = useApp();
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-bg border-t border-line pb-safe">
      <div className="flex justify-around px-2 pt-2 pb-1.5">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => goTab(id)}
            className={`flex flex-col items-center gap-[3px] w-20 text-[10.5px] font-semibold ${tab === id ? "text-primary" : "text-ink3"}`}
          >
            <Icon width={24} height={24} strokeWidth={tab === id ? 2.1 : 1.8} />
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}

export function Sidebar() {
  const { tab, goTab, openSettings } = useApp();
  return (
    <aside className="hidden md:flex flex-col w-[240px] shrink-0 h-screen sticky top-0 bg-surface border-r border-line p-4">
      <div className="px-2 pt-1 pb-5">
        <div className="text-[18px] font-bold tracking-[-0.03em] text-ink">Torah Center</div>
        <div className="text-[12.5px] text-ink2">Classes</div>
      </div>
      <div className="flex flex-col gap-0.5">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => goTab(id)}
            className={`flex items-center gap-3 h-9 px-3 rounded-lg text-[14.5px] font-semibold ${tab === id ? "bg-bg text-primary shadow-sm" : "text-ink2"}`}
          >
            <Icon width={18} height={18} />
            {label}
          </button>
        ))}
      </div>
      <button onClick={openSettings} className="mt-auto flex items-center gap-3 h-9 px-3 rounded-lg text-[14.5px] font-semibold text-ink2">
        Settings
      </button>
    </aside>
  );
}

export function MiniPlayer() {
  const { audioItem, audio, togglePlay, skipAudio, setShowFull } = useApp();
  if (!audioItem) return null;
  const P = useArtPalette(audioArt(audioItem), audioItem.series[0], "dark");
  const frac = audio.duration ? audio.currentTime / audio.duration : 0;
  return (
    <div className="fixed z-40 left-3 right-3 bottom-[76px] md:bottom-4 md:left-[256px] md:right-4 md:max-w-2xl rounded-2xl shadow-[0_10px_24px_-10px_rgba(0,0,0,.4)] overflow-hidden" style={{ background: P.solid, color: P.ink }}>
      <button onClick={() => setShowFull(true)} className="w-full flex items-center gap-3 p-2 pr-3 text-left">
        <Thumb src={bestArt(audioItem)} label={audioItem.series[0]} className="w-[62px]" radius="rounded-[7px]" compact />
        <div className="flex-1 min-w-0">
          <div className="text-[14.5px] font-semibold truncate">{audioItem.title}</div>
          <div className="text-[12.5px]" style={{ color: P.ink2 }}>
            {audio.playing ? "Listening" : "Paused"}, {clock(Math.max(0, audio.duration - audio.currentTime))} left
          </div>
        </div>
        <span
          role="button"
          aria-label={audio.playing ? "Pause" : "Play"}
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
          className="p-1" style={{ color: P.ink }}
        >
          {audio.playing ? <PauseIcon width={24} height={24} /> : <PlayIcon width={24} height={24} />}
        </span>
        <span
          role="button"
          aria-label="Forward 15 seconds"
          onClick={(e) => {
            e.stopPropagation();
            skipAudio(15);
          }}
          className="p-1" style={{ color: P.ink }}
        >
          <Fwd15Icon width={25} height={25} />
        </span>
      </button>
      <i className="absolute left-0 bottom-0 h-[2.5px]" style={{ width: `${frac * 100}%`, background: P.accent }} />
    </div>
  );
}
