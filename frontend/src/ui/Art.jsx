import { useState } from "react";
import { clock } from "../lib/format";
import { WaveIcon } from "./icons";

// Branded stand-in used whenever a class has no artwork (or it fails to load):
// a flat navy/teal panel. The tone is picked from the series name so a series
// always looks the same.
const TONES = ["#094873", "#067A89", "#0B5F7A", "#0A4D73", "#1B6B94", "#0A6E73"];
function toneFor(key = "") {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return TONES[h % TONES.length];
}

function Cover({ label, wave = true, small }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-[8%] text-white" style={{ background: toneFor(label) }}>
      {wave && <WaveIcon width={small ? 22 : 36} height={small ? 22 : 36} className="opacity-90" />}
      {!small && label ? <div className="text-[13px] font-bold leading-tight tracking-tight line-clamp-2 text-center opacity-95">{label}</div> : null}
    </div>
  );
}

function Img({ src, alt, label, small }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) return <Cover label={label} small={small} />;
  return <img src={src} alt={alt} loading="lazy" onError={() => setBad(true)} className="absolute inset-0 w-full h-full object-cover" />;
}

// 16:9 thumbnail with optional duration badge and progress bar.
export function Thumb({ src, label, duration, progress, className = "", radius = "rounded-[12px]", alt = "", compact = false }) {
  return (
    <div className={`relative overflow-hidden aspect-video bg-fill shrink-0 ${radius} ${className}`}>
      <Img src={src} label={label} alt={alt} small={compact} />
      {duration ? (
        <span className="absolute right-1.5 bottom-1.5 px-1.5 py-[1px] rounded-[5px] bg-[rgba(6,25,40,.8)] text-white text-[11px] font-semibold">
          {clock(duration)}
        </span>
      ) : null}
      {progress > 0 && (
        <div className="absolute left-0 right-0 bottom-0 h-1 bg-white/35">
          <i className="block h-full bg-white" style={{ width: `${Math.min(100, progress * 100)}%` }} />
        </div>
      )}
    </div>
  );
}

// Square artwork (the audio player cover, series headers).
export function Square({ src, label, size = 120, radius = 16 }) {
  return (
    <div
      className="relative overflow-hidden bg-fill shrink-0"
      style={{ width: size, height: size, borderRadius: radius }}
    >
      <Img src={src} label={label} alt="" small={typeof size === "number" && size < 120} />
    </div>
  );
}
