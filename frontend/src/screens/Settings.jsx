import { useEffect, useState } from "react";
import { useApp } from "../ctx";
import { BackIcon, CheckIcon } from "../ui/icons";
import { Toggle } from "../ui/bits";
import { setThemePref } from "../lib/theme";
import { loadThemePref, loadAudioRate, saveAudioRate } from "../lib/storage";
import { isNativeApp, installedBuild, latestRelease, downloadAndInstall, LATEST_APK_URL } from "../lib/native";

function ThemeCard({ id, label, selected, onPick }) {
  const preview = {
    light: <div className="w-full h-full p-2.5" style={{ background: "#FDFDFD" }}><i className="block h-[7px] w-[60%] rounded bg-[#0B2A40] mb-1.5" /><i className="block h-[30px] rounded-md bg-[#094873] mb-1.5" /><i className="block h-[5px] w-[80%] rounded bg-[#C9D6DF]" /></div>,
    dark: <div className="w-full h-full p-2.5" style={{ background: "#0A1A28" }}><i className="block h-[7px] w-[60%] rounded bg-[#EAF2F7] mb-1.5" /><i className="block h-[30px] rounded-md bg-[#1E5F8A] mb-1.5" /><i className="block h-[5px] w-[80%] rounded bg-[#2A4560]" /></div>,
    auto: <div className="w-full h-full" style={{ background: "linear-gradient(115deg,#FDFDFD 50%,#0A1A28 50%)" }} />,
  }[id];
  return (
    <button onClick={onPick} className="flex-1 flex flex-col items-center gap-2.5">
      <div className={`w-full h-[92px] rounded-[14px] overflow-hidden border-[2.5px] ${selected ? "border-accent" : "border-line"}`}>{preview}</div>
      <span className="text-[14px] font-semibold">{label}</span>
      {selected ? (
        <span className="w-[22px] h-[22px] rounded-full bg-accent text-onprimary flex items-center justify-center"><CheckIcon width={13} height={13} strokeWidth={3} /></span>
      ) : (
        <span className="w-[22px] h-[22px] rounded-full border-[1.5px] border-ink3" />
      )}
    </button>
  );
}

const RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];

function Updates() {
  const native = isNativeApp();
  const [installed, setInstalled] = useState(null);
  const [state, setState] = useState({ phase: "idle" }); // idle | checking | none | found | downloading | error
  useEffect(() => {
    installedBuild().then(setInstalled);
  }, []);

  const check = async () => {
    setState({ phase: "checking" });
    try {
      const rel = await latestRelease();
      const have = installed?.build || 0;
      setState(rel.build > have ? { phase: "found", rel } : { phase: "none" });
    } catch (e) {
      setState({ phase: "error", message: e.message });
    }
  };

  const update = async () => {
    const { rel } = state;
    setState({ phase: "downloading", pct: 0, rel });
    try {
      await downloadAndInstall(rel.url, (done, total) => setState({ phase: "downloading", pct: total ? done / total : 0, rel }));
      setState({ phase: "idle" });
    } catch (e) {
      setState({ phase: "error", message: e.message || "The update didn't finish." });
    }
  };

  const btn = "h-11 px-5 rounded-[12px] bg-primary text-onprimary font-bold text-[15.5px]";
  if (!native) {
    return (
      <div className="rounded-2xl bg-surface p-4">
        <div className="text-[16px] font-semibold">Get the Android app</div>
        <p className="text-[14px] text-ink2 mt-1 leading-5">Install Torah Center Classes on your phone. The app can update itself from Settings.</p>
        <a href={LATEST_APK_URL} className={`${btn} mt-3 inline-flex items-center`}>Download for Android</a>
      </div>
    );
  }
  return (
    <div className="rounded-2xl bg-surface p-4">
      <div className="flex items-baseline justify-between">
        <div className="text-[16px] font-semibold">App version</div>
        <div className="text-[14px] text-ink2">{installed ? `Build ${installed.build}` : "…"}</div>
      </div>
      {state.phase === "found" && (
        <p className="text-[14px] text-ink2 mt-2">A new version is ready (build {state.rel.build}, {(state.rel.size / 1048576).toFixed(1)} MB).</p>
      )}
      {state.phase === "none" && <p className="text-[14px] text-ink2 mt-2">You're on the latest version.</p>}
      {state.phase === "error" && <p className="text-[14px] text-red-500 mt-2">{state.message}</p>}
      {state.phase === "downloading" && (
        <div className="mt-3">
          <div className="h-1.5 rounded bg-fill overflow-hidden"><i className="block h-full bg-accent" style={{ width: `${Math.round((state.pct || 0) * 100)}%` }} /></div>
          <p className="text-[13px] text-ink2 mt-1.5">Downloading… Android will ask you to confirm the install.</p>
        </div>
      )}
      <div className="mt-3">
        {state.phase === "found" ? (
          <button onClick={update} className={btn}>Update now</button>
        ) : (
          <button onClick={check} disabled={state.phase === "checking" || state.phase === "downloading"} className={`${btn} disabled:opacity-60`}>
            {state.phase === "checking" ? "Checking…" : "Check for updates"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Settings() {
  const { back, feed } = useApp();
  const [pref, setPref] = useState(loadThemePref());
  const [rate, setRate] = useState(loadAudioRate());
  const pick = (p) => {
    setPref(p);
    setThemePref(p);
  };
  return (
    <div className="pb-10">
      <header className="px-5 pt-3 flex items-center gap-3">
        <button onClick={back} aria-label="Back" className="w-10 h-10 rounded-full bg-fill flex items-center justify-center"><BackIcon /></button>
        <h1 className="text-[34px] leading-[41px] font-bold tracking-[-0.03em]">Settings</h1>
      </header>

      <div className="px-5 mt-6">
        <h2 className="text-[22px] font-bold tracking-[-0.025em]">Appearance</h2>
        <p className="text-[14.5px] text-ink2 mt-1 mb-3.5 leading-5">Choose how the app looks. Automatic follows your phone.</p>
        <div className="flex gap-3">
          <ThemeCard id="light" label="Light" selected={pref === "light"} onPick={() => pick("light")} />
          <ThemeCard id="dark" label="Dark" selected={pref === "dark"} onPick={() => pick("dark")} />
          <ThemeCard id="auto" label="Automatic" selected={pref === "auto"} onPick={() => pick("auto")} />
        </div>
      </div>

      <div className="px-5 mt-7">
        <h2 className="text-[22px] font-bold tracking-[-0.025em] mb-2.5">Playback</h2>
        <div className="rounded-2xl bg-surface p-4">
          <div className="text-[16px] font-semibold">Default speed for audio</div>
          <div className="flex gap-2 mt-3 flex-wrap">
            {RATES.map((r) => (
              <button
                key={r}
                onClick={() => {
                  setRate(r);
                  saveAudioRate(r);
                }}
                className={`h-9 px-3.5 rounded-full text-[14.5px] font-semibold ${rate === r ? "bg-primary text-onprimary" : "bg-fill text-ink"}`}
              >
                {r}×
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="px-5 mt-7">
        <h2 className="text-[22px] font-bold tracking-[-0.025em] mb-2.5">App</h2>
        <Updates />
        {feed && <p className="text-[12.5px] text-ink3 mt-3">{feed.classes.length} classes loaded.</p>}
      </div>
    </div>
  );
}
