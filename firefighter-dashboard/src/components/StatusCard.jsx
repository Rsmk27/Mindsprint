const COLOR_MAP = {
  green: {
    border: "border-emerald-500/25",
    glow: "from-emerald-500/10 to-transparent",
    text: "text-emerald-400",
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    bar: "bg-gradient-to-r from-emerald-500 to-teal-400",
    dot: "bg-emerald-400",
    tag: "CLEAR",
  },
  orange: {
    border: "border-amber-500/30",
    glow: "from-amber-500/12 to-transparent",
    text: "text-amber-400",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/35",
    bar: "bg-gradient-to-r from-amber-500 to-orange-400",
    dot: "bg-amber-400",
    tag: "ELEVATED",
  },
  red: {
    border: "border-red-500/45",
    glow: "from-red-500/15 to-transparent",
    text: "text-red-400",
    badge: "bg-red-500/20 text-red-300 border-red-500/45",
    bar: "bg-gradient-to-r from-red-500 to-rose-400",
    dot: "bg-red-500 animate-ping",
    tag: "HAZARD",
  },
  blue: {
    border: "border-slate-700/70",
    glow: "from-slate-500/5 to-transparent",
    text: "text-slate-400",
    badge: "bg-slate-800 text-slate-400 border-slate-700",
    bar: "bg-slate-600",
    dot: "bg-slate-500",
    tag: "OFFLINE",
  },
};

export default function StatusCard({ label, value, unit, color = "green", sublabel }) {
  const c = COLOR_MAP[color] || COLOR_MAP.green;
  const hasValue = value !== null && value !== undefined;
  const pct = hasValue ? Math.min(100, Math.max(4, (Number(value) / 600) * 100)) : 0;

  return (
    <div
      className={`relative rounded-2xl border ${c.border} bg-[#111723]/90 backdrop-blur-md p-4 shadow-lg overflow-hidden transition-all duration-300 hover:border-slate-600/80`}
    >
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${c.glow}`} />

      <div className="relative z-10 flex flex-col justify-between h-full gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-slate-800/90 border border-slate-700/70 flex items-center justify-center text-sky-400">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 3h6" />
                <path d="M10 3v6l-4.5 7.5A2 2 0 0 0 7.2 19.5h9.6a2 2 0 0 0 1.7-3L14 9V3" />
              </svg>
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              {label}
            </span>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${c.badge}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
            {c.tag}
          </span>
        </div>

        <div>
          <div className="flex items-baseline gap-1.5">
            <span className={`text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight ${c.text}`}>
              {hasValue ? value : "N/A"}
            </span>
            {unit && hasValue && <span className="text-xs font-mono uppercase text-slate-400">{unit}</span>}
          </div>

          <div className="w-full h-2 bg-slate-800/90 rounded-full overflow-hidden mt-2.5 border border-slate-700/50">
            <div className={`h-full rounded-full transition-all duration-700 ${c.bar}`} style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
          <span className="truncate">{sublabel || "Atmospheric sensor"}</span>
          <span className="font-mono text-[10px] text-slate-500">LIMIT 650</span>
        </div>
      </div>
    </div>
  );
}
