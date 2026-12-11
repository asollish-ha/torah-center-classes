import { TvIcon, WaveIcon } from "./icons";

// The two format icons shown under every class, same everywhere.
export function Formats({ video, audio, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-ink2">
      {video && <TvIcon width={15} height={15} strokeWidth={1.8} />}
      {audio && <WaveIcon width={14} height={14} />}
      {children}
    </span>
  );
}

export function Segmented({ options, value, onChange, className = "" }) {
  return (
    <div className={`flex bg-fill rounded-[11px] p-[2px] ${className}`}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`flex-1 h-[32px] rounded-[9px] text-[13.5px] font-semibold flex items-center justify-center gap-1.5 ${
            value === o.value ? "bg-bg text-ink shadow-[0_1px_3px_rgba(9,40,70,.18)]" : "text-ink2"
          }`}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 h-9 px-4 rounded-full text-[15px] font-semibold whitespace-nowrap ${
        active ? "bg-primary text-onprimary" : "bg-fill text-ink"
      }`}
    >
      {children}
    </button>
  );
}

export function RoundBtn({ onClick, label, children, className = "", active }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={`w-10 h-10 rounded-full flex items-center justify-center ${active ? "text-accent" : ""} ${className}`}
    >
      {children}
    </button>
  );
}

export function Toggle({ on, onChange }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`relative w-[46px] h-[28px] rounded-full shrink-0 transition-colors ${on ? "bg-accent" : "bg-fill"}`}
    >
      <i className={`absolute top-[2px] w-6 h-6 rounded-full bg-[#fefefe] shadow transition-all ${on ? "left-[20px]" : "left-[2px]"}`} />
    </button>
  );
}

export function Tag({ children, onClick }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center h-6 px-2.5 rounded-full bg-tint text-accent text-[12.5px] font-semibold"
    >
      {children}
    </button>
  );
}

export function Section({ title, action, onAction, children }) {
  return (
    <section className="mt-7">
      <div className="flex items-baseline justify-between px-5">
        <h2 className="text-[22px] font-bold tracking-[-0.025em]">{title}</h2>
        {action && (
          <button onClick={onAction} className="text-[15px] font-semibold text-accent">
            {action}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}
