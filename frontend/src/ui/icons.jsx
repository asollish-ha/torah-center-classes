// Simple outline icons (24px grid). Shapes match the approved designs.
const base = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" };
const mk = (children, extra = {}) => (props) => (
  <svg {...base} {...extra} {...props}>{children}</svg>
);
const solid = (children) => (props) => (
  <svg width={22} height={22} viewBox="0 0 24 24" fill="currentColor" {...props}>{children}</svg>
);

export const HomeIcon = mk(<path d="M3.5 11 12 4l8.5 7M6 9.6V19.5h12V9.6" />);
export const BrowseIcon = mk(<><rect x="4" y="4" width="7" height="7" rx="2.2" /><rect x="13" y="4" width="7" height="7" rx="2.2" /><rect x="4" y="13" width="7" height="7" rx="2.2" /><rect x="13" y="13" width="7" height="7" rx="2.2" /></>);
export const LibraryIcon = mk(<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" />);
export const SearchIcon = mk(<><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.6 15.6 4.4 4.4" /></>);
export const BackIcon = mk(<path d="m14.5 5-7 7 7 7" />);
export const ChevronRightIcon = mk(<path d="m9.5 5 7 7-7 7" />);
export const ChevronDownIcon = mk(<path d="m5 9.5 7 7 7-7" />);
export const PlayIcon = solid(<path d="M8.2 5.3v13.4c0 .8.9 1.3 1.6.9l10.4-6.7c.6-.4.6-1.3 0-1.7L9.8 4.4c-.7-.4-1.6.1-1.6.9z" />);
export const PauseIcon = solid(<><rect x="6.2" y="4.6" width="4.1" height="14.8" rx="1.3" /><rect x="13.7" y="4.6" width="4.1" height="14.8" rx="1.3" /></>);
export const WaveIcon = mk(<path d="M4 10v4M8 6.5v11M12 3.5v17M16 7.5v9M20 10v4" />, { strokeWidth: 2.1 });
export const TvIcon = mk(<><rect x="3.5" y="5" width="17" height="12" rx="2.5" /><path d="M9 20.5h6" /></>);
export const HeartIcon = ({ filled, ...p }) => (
  <svg {...base} {...p} fill={filled ? "currentColor" : "none"}><path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" /></svg>
);
export const ShareIcon = mk(<path d="M12 14.5V4M8.2 7.6 12 3.8l3.8 3.8M6 11H5v8.5h14V11h-1" />);
export const DownloadIcon = mk(<path d="M12 4v11M7.6 10.8 12 15.2l4.4-4.4M5 19.5h14" />);
export const MoreIcon = solid(<><circle cx="5.5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="18.5" cy="12" r="1.7" /></>);
export const Back15Icon = mk(<path d="M7 9a7.5 7.5 0 1 1-1.2 6.2M7 4.5V9h4.5" />, { strokeWidth: 1.7 });
export const Fwd15Icon = mk(<path d="M17 9a7.5 7.5 0 1 0 1.2 6.2M17 4.5V9h-4.5" />, { strokeWidth: 1.7 });
export const MoonIcon = mk(<path d="M19.5 14.2A7.8 7.8 0 0 1 9.8 4.5a7.8 7.8 0 1 0 9.7 9.7z" />);
export const GaugeIcon = mk(<path d="M4.5 17a8 8 0 1 1 15 0M12 13l3.8-4" />);
export const QuoteIcon = mk(<><path d="M5 6h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 17h-7l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 6z" /><path d="M8 10h8M8 13h5" /></>);
export const CheckIcon = mk(<path d="m5.5 12.5 4.2 4.2L18.8 7.6" />, { strokeWidth: 2.4 });
export const CloseIcon = mk(<path d="m6 6 12 12M18 6 6 18" />, { strokeWidth: 2.2 });
export const PlusIcon = mk(<path d="M12 5v14M5 12h14" />, { strokeWidth: 2.1 });
export const GearIcon = mk(<><circle cx="12" cy="12" r="3.2" /><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6" /></>);
export const SunIcon = mk(<><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>);
export const SparkleIcon = mk(<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />);
export const SortIcon = mk(<path d="M7 5v14M4 8l3-3 3 3M17 19V5M14 16l3 3 3-3" />);
