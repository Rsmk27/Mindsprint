import { useState, useEffect } from "react";

export default function LastUpdated({ lastUpdated }) {
  const [nowUnix, setNowUnix] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const interval = setInterval(() => {
      setNowUnix(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const secondsAgo = lastUpdated ? Math.max(0, nowUnix - lastUpdated) : null;
  const isStale = secondsAgo !== null && secondsAgo > 30;

  return (
    <div
      className={`hidden md:flex items-center gap-2 px-2.5 py-1 rounded-full border text-[11px] font-mono tabular-nums ${
        isStale
          ? "bg-red-500/10 border-red-500/35 text-red-300"
          : "bg-slate-800/80 border-slate-700/70 text-slate-300"
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${isStale ? "bg-red-400 animate-pulse" : "bg-emerald-400"}`} />
      {secondsAgo === null ? (
        <span>NO SIGNAL</span>
      ) : isStale ? (
        <span>STALE · {secondsAgo}s</span>
      ) : (
        <span>SYNC {secondsAgo}s</span>
      )}
    </div>
  );
}
