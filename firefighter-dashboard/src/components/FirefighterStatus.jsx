const STATUS_CONFIG = {
  safe: {
    label: "OPERATIONAL",
    short: "SAFE",
    color: "text-emerald-400",
    border: "border-emerald-500/25",
    glow: "from-emerald-500/10 to-transparent",
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
    dot: "bg-emerald-400",
    desc: "All vitals & atmospheric thresholds nominal",
    pulsing: false,
  },
  warning: {
    label: "CAUTION",
    short: "WARN",
    color: "text-amber-400",
    border: "border-amber-500/35",
    glow: "from-amber-500/12 to-transparent",
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/40",
    dot: "bg-amber-400 animate-pulse",
    desc: "Elevated exposure — monitor unit closely",
    pulsing: false,
  },
  sos: {
    label: "SOS",
    short: "SOS",
    color: "text-rose-400",
    border: "border-rose-500/75",
    glow: "from-rose-600/30 to-transparent",
    badge: "bg-rose-600/30 text-rose-200 border-rose-500/70",
    dot: "bg-rose-500 animate-ping",
    desc: "Manual SOS distress button pressed — immediate dispatch!",
    pulsing: true,
  },
  critical: {
    label: "CRITICAL",
    short: "CRIT",
    color: "text-red-400",
    border: "border-red-500/55",
    glow: "from-red-500/20 to-transparent",
    badge: "bg-red-500/20 text-red-300 border-red-500/50",
    dot: "bg-red-500 animate-ping",
    desc: "Emergency threshold breached — dispatch aid",
    pulsing: true,
  },
  offline: {
    label: "OFFLINE",
    short: "OFF",
    color: "text-slate-400",
    border: "border-slate-700/70",
    glow: "from-slate-500/5 to-transparent",
    badge: "bg-slate-800 text-slate-400 border-slate-700",
    dot: "bg-slate-500",
    desc: "No telemetry received for over 30 seconds",
    pulsing: false,
  },
  unknown: {
    label: "STANDBY",
    short: "WAIT",
    color: "text-slate-300",
    border: "border-slate-700/70",
    glow: "from-slate-500/5 to-transparent",
    badge: "bg-slate-800 text-slate-300 border-slate-700",
    dot: "bg-slate-400",
    desc: "Awaiting telemetry handshake...",
    pulsing: false,
  },
};

export default function FirefighterStatus({ status }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.unknown;

  return (
    <div
      className={`relative rounded-2xl border ${cfg.border} bg-[#111723]/90 backdrop-blur-md p-4 shadow-lg overflow-hidden transition-all duration-300 hover:border-slate-600/80 ${
        cfg.pulsing ? "animate-pulse-border" : ""
      }`}
    >
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${cfg.glow}`} />

      <div className="relative z-10 flex flex-col justify-between h-full gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-slate-800/90 border border-slate-700/70 flex items-center justify-center text-orange-400">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Unit Status
            </span>
          </div>
          <span className="relative flex h-2.5 w-2.5">
            <span className={`inline-flex rounded-full h-2.5 w-2.5 ${cfg.dot}`} />
          </span>
        </div>

        <div className="flex items-center gap-3 my-1">
          <span className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-sm font-mono font-bold tracking-wider border ${cfg.badge}`}>
            {cfg.label}
          </span>
        </div>

        <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-800/80 leading-relaxed">
          {cfg.desc}
        </p>
      </div>
    </div>
  );
}
