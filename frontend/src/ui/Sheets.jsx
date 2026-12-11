import { useEffect } from "react";

export function ShareSheet({ item, onClose, onToast }) {
  const source = item.sources.find((s) => s.url && s.url !== "#");
  const url = source?.url || window.location.href;
  const row = (label, onClick) => (
    <button onClick={onClick} className="w-full text-left px-5 h-14 text-[17px] font-medium border-b border-line last:border-0">{label}</button>
  );
  return (
    <div className="fixed inset-0 z-[70] flex items-end">
      <div className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div className="relative w-full bg-bg rounded-t-[20px] pb-safe animate-[slide-up_0.2s_ease-out]">
        <div className="w-10 h-1 rounded-full bg-line mx-auto my-2.5" />
        {navigator.share && row("Share…", async () => { try { await navigator.share({ title: item.title, url }); } catch {} onClose(); })}
        {row("Copy link", async () => { try { await navigator.clipboard.writeText(url); onToast("Link copied"); } catch { onToast("Couldn't copy the link"); } onClose(); })}
        {row("Message", () => { window.open(`sms:?&body=${encodeURIComponent(`${item.title} ${url}`)}`, "_blank"); onClose(); })}
        {row("Email", () => { window.open(`mailto:?subject=${encodeURIComponent(item.title)}&body=${encodeURIComponent(url)}`, "_blank"); onClose(); })}
        <button onClick={onClose} className="w-full h-14 text-[17px] font-semibold text-accent">Cancel</button>
      </div>
    </div>
  );
}

export function Toast({ message, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2200);
    return () => clearTimeout(t);
  }, [message]);
  return (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-[150px] md:bottom-24 z-[80] px-4 h-10 rounded-full bg-ink text-bg text-[14px] font-semibold flex items-center shadow-lg">
      {message}
    </div>
  );
}
