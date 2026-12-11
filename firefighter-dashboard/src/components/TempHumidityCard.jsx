function getTempTone(temp) {
  if (temp >= 60) return "red";
  if (temp >= 45) return "amber";
  return "emerald";
}

const TONE_MAP = {
  emerald: {
    text: "text-emerald-400",
    border: "border-emerald-500/25",
    glow: "from-emerald-500/10 to-transparent",
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    bar: "bg-gradient-to-r from-emerald-500 to-teal-400",
    dot: "bg-emerald-400",
    label: "NOMINAL",
  },
  amber: {
    text: "text-amber-400",
    border: "border-amber-500/30",
    glow: "from-amber-500/12 to-transparent",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/35",
    bar: "bg-gradient-to-r from-amber-500 to-orange-400",
    dot: "bg-amber-400",
    label: "ELEVATED",
  },
  red: {
    text: "text-red-400",
    border: "border-red-500/45",
    glow: "from-red-500/15 to-transparent",
    badge: "bg-red-500/20 text-red-300 border-red-500/45",
    bar: "bg-gradient-to-r from-red-500 to-rose-400",
    dot: "bg-red-500 animate-ping",
    label: "CRITICAL",
  },
  slate: {
    text: "text-slate-400",
    border: "border-slate-700/70",
    glow: "from-slate-500/5 to-transparent",
    badge: "bg-slate-800 text-slate-400 border-slate-700",
    bar: "bg-slate-600",
    dot: "bg-slate-500",
    label: "OFFLINE",
  },
};

export default function TempHumidityCard({ temperature, humidity, isOffline = false }) {
  const toneKey = isOffline ? "slate" : getTempTone(temperature ?? 0);
  const t = TONE_MAP[toneKey];
  const tempPct = isOffline || temperature == null ? 0 : Math.min(100, Math.max(0, (temperature / 90) * 100));
  const humPct = isOffline || humidity == null ? 0 : Math.min(100, Math.max(0, humidity));

  return (
    <div
      className={`relative rounded-2xl border ${t.border} bg-[#111723]/90 backdrop-blur-md p-4 shadow-lg overflow-hidden transition-all duration-300 hover:border-slate-600/80`}
    >
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${t.glow}`} />

      <div className="relative z-10 flex flex-col justify-between h-full gap-3">
        {/* Thermal Header */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-slate-800/90 border border-slate-700/70 flex items-center justify-center text-orange-400">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
                </svg>
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                Thermal Core
              </span>
            </div>
            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${t.badge}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${t.dot}`} />
              {t.label}
            </span>
          </div>

          <div className="flex items-baseline justify-between mt-1">
            <div className="flex items-baseline gap-1">
              <span className={`text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight ${t.text}`}>
                {temperature != null ? temperature.toFixed(1) : "N/A"}
              </span>
              {temperature != null && <span className="text-sm font-mono text-slate-400">°C</span>}
            </div>
            <div className="text-[10px] font-mono text-slate-500">
              WARN 45° · CRIT 60°
            </div>
          </div>

          {/* Thermal progress track with threshold ticks */}
          <div className="relative w-full h-2 bg-slate-800/90 rounded-full overflow-hidden mt-2.5 border border-slate-700/50">
            <div
              className={`h-full rounded-full transition-all duration-700 ${t.bar}`}
              style={{ width: `${tempPct}%` }}
            />
          </div>
        </div>

        {/* Humidity Section */}
        <div className="pt-2.5 border-t border-slate-800/90">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5 text-slate-400">
              <svg className="w-3.5 h-3.5 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
              </svg>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em]">Humidity</span>
            </div>
            <div className="flex items-baseline gap-0.5 font-mono tabular-nums">
              <span className="text-lg font-bold text-sky-400">{humidity ?? "N/A"}</span>
              {humidity != null && <span className="text-xs text-slate-400">%</span>}
            </div>
          </div>

          <div className="w-full h-1.5 bg-slate-800/90 rounded-full overflow-hidden border border-slate-700/50">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-700"
              style={{ width: `${humPct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
