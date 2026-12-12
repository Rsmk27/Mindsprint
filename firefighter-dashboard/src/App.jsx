import { useState, useEffect, useRef } from "react";
import toast, { Toaster } from "react-hot-toast";
import { useFirefighterData } from "./hooks/useFirefighterData";
import StatusCard from "./components/StatusCard";
import GPSMap from "./components/GPSMap";
import TempHumidityCard from "./components/TempHumidityCard";
import FirefighterStatus from "./components/FirefighterStatus";
import LastUpdated from "./components/LastUpdated";
import TempHistoryChart from "./components/TempHistoryChart";

const FIREFIGHTER_UNITS = [
  { id: "firefighter_01", label: "FF-01", role: "Entry Lead" },
  { id: "firefighter_02", label: "FF-02", role: "Search" },
  { id: "firefighter_03", label: "FF-03", role: "Backup" },
  { id: "firefighter_04", label: "FF-04", role: "Ventilation" },
  { id: "firefighter_05", label: "FF-05", role: "Rescue" },
];

const PRIMARY_REAL_UNIT_ID = "firefighter_01";

const STATUS_BADGE_MAP = {
  safe: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  warning: "bg-amber-500/15 text-amber-300 border-amber-500/35",
  critical: "bg-red-500/20 text-red-300 border-red-500/45",
  sos: "bg-rose-600/30 text-rose-200 border-rose-500/70",
  offline: "bg-slate-800 text-slate-400 border-slate-700",
  unknown: "bg-slate-800 text-slate-400 border-slate-700",
};

const STATUS_DOT_MAP = {
  safe: "bg-emerald-400",
  warning: "bg-amber-400",
  critical: "bg-red-500 animate-ping",
  sos: "bg-rose-500 animate-ping",
  offline: "bg-slate-500",
  unknown: "bg-slate-500",
};

function getSeedFromId(id) {
  return String(id)
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
}

function buildMockRosterSnapshot(unitId, tick) {
  const seed = getSeedFromId(unitId);
  const phase = (seed % 19) * 0.15;

  const temperature = parseFloat((41 + Math.sin(tick * 0.2 + phase) * 4.5 + (Math.random() - 0.5) * 0.6).toFixed(1));
  const gasLevel = Math.max(90, Math.round(210 + Math.sin(tick * 0.24 + phase) * 90 + (Math.random() - 0.5) * 24));
  const fallDetected = (tick + seed) % 31 === 0;

  let status = "safe";
  if (fallDetected || temperature >= 54 || gasLevel >= 650) status = "critical";
  else if (temperature >= 47 || gasLevel >= 500) status = "warning";

  return {
    temperature,
    gasLevel,
    fallDetected,
    status,
    lastUpdated: Math.floor(Date.now() / 1000),
  };
}

// ── Live Clock ────────────────────────────────────────────────────────────
function LiveClock() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <span className="font-mono text-xs text-slate-300 tabular-nums hidden sm:inline px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800">
      {time.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
    </span>
  );
}

// ── Mode Toggle Button ────────────────────────────────────────────────────
function ModeToggle({ mode, firebaseOk, onToggle }) {
  const isDemo = mode === "demo";
  const isFailed = firebaseOk === false;

  return (
    <button
      onClick={onToggle}
      title={isDemo ? "Switch to Live Firebase mode" : "Switch to Demo mode (no Firebase needed)"}
      className={`
        flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] font-mono font-semibold transition-all duration-200 flex-shrink-0 cursor-pointer
        ${isDemo
          ? "bg-violet-500/15 border-violet-500/40 text-violet-300 hover:bg-violet-500/25"
          : isFailed
            ? "bg-red-500/15 border-red-500/40 text-red-300 hover:bg-red-500/25"
            : "bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25"
        }
      `}
    >
      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isDemo ? "bg-violet-400" : isFailed ? "bg-red-400 animate-pulse" : "bg-emerald-400"}`} />
      <span>{isDemo ? "DEMO" : isFailed ? "ERR" : "LIVE"}</span>
      <span className="opacity-50 hidden sm:inline">·</span>
      <span className="opacity-75 font-normal hidden sm:inline">{isDemo ? "GO LIVE" : "SIMULATE"}</span>
    </button>
  );
}

// ── Demo Banner ───────────────────────────────────────────────────────────
function DemoBanner({ error, onGoLive }) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 px-4 py-2 bg-violet-950/60 border-b border-violet-500/30 text-xs backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <span className="px-2 py-0.5 rounded-md bg-violet-500/20 border border-violet-400/40 text-violet-200 font-mono text-[10px] font-bold tracking-wider">
          SIMULATION MODE
        </span>
        <span className="text-violet-200/85">
          {error
            ? `Firebase unavailable (${error}). Streaming simulated telemetry.`
            : "Viewing animated mock telemetry. No Firebase connection required."}
        </span>
      </div>
      <button
        onClick={onGoLive}
        className="sm:ml-auto px-3 py-1 rounded-full bg-violet-500/20 border border-violet-400/40 text-violet-200 hover:bg-violet-500/35 transition-colors text-[11px] font-mono font-semibold flex-shrink-0 cursor-pointer"
      >
        CONNECT LIVE →
      </button>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────
export default function App() {
  const [activeFirefighterId, setActiveFirefighterId] = useState(PRIMARY_REAL_UNIT_ID);
  const [rosterTick, setRosterTick] = useState(0);
  const { data, loading, error, tempHistory, mode, firebaseOk, toggleMode } =
    useFirefighterData(activeFirefighterId, "demo");

  useEffect(() => {
    const t = setInterval(() => setRosterTick((prev) => prev + 1), 4000);
    return () => clearInterval(t);
  }, []);

  const activeUnit = FIREFIGHTER_UNITS.find((unit) => unit.id === activeFirefighterId) ?? FIREFIGHTER_UNITS[0];
  const displayData = data;

  const isDemo = mode === "demo";
  const isDeviceOffline = data?.status === "offline";
  const isSosActive = Boolean(data?.sosActive) && !isDeviceOffline;
  const prevSosRef = useRef(false);

  useEffect(() => {
    if (isSosActive && !prevSosRef.current) {
      toast.error(`SOS DISTRESS SIGNAL — ${activeUnit.label} pressed SOS button!`, {
        duration: 6000,
      });
    }
    prevSosRef.current = isSosActive;
  }, [isSosActive, activeUnit.label]);
  const telemetryUnavailable =
    isDeviceOffline &&
    data?.temperature == null &&
    data?.humidity == null &&
    data?.gasLevel == null;

  return (
    <div className="w-screen min-h-screen lg:h-screen bg-[#080b11] bg-tactical-grid text-slate-100 flex flex-col lg:overflow-hidden">
      <Toaster position="top-right" />

      {/* ── TOP COMMAND BAR ── */}
      <header className="flex flex-wrap items-center justify-between px-3 sm:px-5 py-2.5 border-b border-slate-800/90 bg-[#0c1018]/90 backdrop-blur-md sticky top-0 z-50 gap-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500 to-red-600 p-[1px] shadow-lg shadow-orange-500/20 flex-shrink-0">
            <div className="w-full h-full rounded-[11px] bg-[#0f141e] flex items-center justify-center text-orange-400">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2c1.5 3 4 4.5 4 8a4 4 0 1 1-8 0c0-1.5.5-3 1.5-4.5C9.5 7 11 7.5 11 9c0-2.5 1-5 1-7z" />
                <path d="M12 22c4.4 0 8-3.2 8-7.5 0-3-1.5-5.5-3.5-7.5" />
              </svg>
            </div>
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-slate-100 leading-none">
              FFSD
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          {data && <LastUpdated lastUpdated={data.lastUpdated} />}

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-700/70">
            <span className="text-[10px] font-mono text-slate-400">ACTIVE</span>
            <span className="text-xs font-mono font-bold text-orange-400">{activeUnit.label}</span>
          </div>

          <ModeToggle mode={mode} firebaseOk={firebaseOk} onToggle={toggleMode} />
          <LiveClock />
        </div>
      </header>

      {/* ── DEMO BANNER ── */}
      {isDemo && <DemoBanner error={error} onGoLive={toggleMode} />}

      {/* ── SOS EMERGENCY BANNER ── */}
      {isSosActive && (
        <div className="bg-rose-950/90 border-b border-rose-500/60 px-4 py-2 flex flex-wrap items-center justify-between gap-2 animate-pulse">
          <div className="flex items-center gap-2.5 text-xs font-mono font-bold text-rose-100">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
            <span>
              SOS DISTRESS ACTIVE — {activeUnit.label} MANUAL SOS BUTTON PRESSED
            </span>
          </div>
          <span className="text-[11px] font-mono text-rose-200">
            GPS: {displayData?.gps?.lat?.toFixed(6)}, {displayData?.gps?.lng?.toFixed(6)}
          </span>
        </div>
      )}

      {/* ── MAIN WORKSPACE ── */}
      <main className="flex-1 w-full p-2.5 sm:p-4 flex flex-col lg:flex-row gap-3 lg:overflow-hidden">

        {/* ── LEFT TACTICAL RAIL: SQUAD ROSTER ── */}
        <aside className="w-full lg:w-72 xl:w-80 flex-shrink-0 flex flex-col gap-3">
          <section className="rounded-2xl border border-slate-800/90 bg-[#111723]/90 backdrop-blur-md p-3.5 shadow-lg flex-1 flex flex-col">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800/80">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-orange-500" />
                <h2 className="text-xs font-semibold text-slate-200 uppercase tracking-[0.14em]">
                  Squad Roster
                </h2>
              </div>
              <span className="text-[11px] font-mono text-slate-400">{FIREFIGHTER_UNITS.length} UNITS</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-2">
              {FIREFIGHTER_UNITS.map((unit, index) => {
                const isRealUnit = unit.id === PRIMARY_REAL_UNIT_ID;
                const preview = isRealUnit
                  ? {
                      status: data?.status ?? "unknown",
                      temperature: data?.temperature,
                    }
                  : buildMockRosterSnapshot(unit.id, rosterTick + index * 2);

                const isActive = unit.id === activeFirefighterId;
                const statusKey = preview.status || "unknown";

                return (
                  <button
                    key={unit.id}
                    onClick={() => setActiveFirefighterId(unit.id)}
                    className={`relative rounded-xl border p-2.5 text-left transition-all duration-200 cursor-pointer overflow-hidden ${
                      isActive
                        ? "border-orange-500/60 bg-orange-500/10 shadow-md shadow-orange-950/30"
                        : "border-slate-800/90 bg-[#0d121c]/80 hover:border-slate-700 hover:bg-slate-800/40"
                    }`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-orange-500" />
                    )}

                    <div className="flex items-center justify-between gap-2 pl-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${STATUS_DOT_MAP[statusKey] ?? STATUS_DOT_MAP.unknown}`} />
                        <span className="text-xs font-mono font-bold text-slate-100">{unit.label}</span>
                      </div>
                      <span
                        className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-full border ${
                          STATUS_BADGE_MAP[statusKey] ?? STATUS_BADGE_MAP.unknown
                        }`}
                      >
                        {String(statusKey).toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-2 pl-1">
                      <span className="text-[11px] text-slate-400">{unit.role}</span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-200">
                        {preview.temperature != null ? `${preview.temperature}°C` : "--"}
                        {!isRealUnit && <span className="text-slate-500 ml-1">· sim</span>}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Hardware & Threshold Summary (Desktop Rail Footer) */}
            {displayData && (
              <div className="hidden lg:block mt-auto pt-3 border-t border-slate-800/80 space-y-2 text-[11px] font-mono">
                <div className="flex items-center justify-between text-slate-400">
                  <span>HARDWARE</span>
                  <span className="text-orange-400 font-semibold">ESP32-NODE</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>STREAM</span>
                  <span className="text-slate-200">{isDemo ? "SIMULATED" : "FIREBASE RTDB"}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>COORDS</span>
                  <span className="text-emerald-400 tabular-nums">
                    {displayData.gps?.lat?.toFixed(3)}, {displayData.gps?.lng?.toFixed(3)}
                  </span>
                </div>
              </div>
            )}
          </section>
        </aside>

        {/* ── RIGHT COMMAND CANVAS ── */}
        <section className="flex-1 flex flex-col gap-3 min-w-0 lg:overflow-hidden">
          {loading && (
            <div className="flex items-center justify-center flex-1 rounded-2xl border border-slate-800/80 bg-[#111723]/60 min-h-[320px]">
              <div className="flex flex-col items-center gap-4">
                <div className="w-11 h-11 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin" />
                <p className="text-slate-400 text-xs font-mono tracking-wider uppercase">
                  {mode === "live" ? "Establishing Firebase telemetry link…" : "Initializing simulation engine…"}
                </p>
              </div>
            </div>
          )}

          {!loading && displayData && (
            <>
              {/* ROW 1: 3-Column Telemetry Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 flex-shrink-0">
                <TempHumidityCard
                  temperature={displayData.temperature}
                  humidity={displayData.humidity}
                  isOffline={telemetryUnavailable}
                />

                <StatusCard
                  label="MQ-2 Gas"
                  value={displayData.gasLevel}
                  unit="ppm"
                  color={
                    telemetryUnavailable
                      ? "blue"
                      : displayData.gasLevel >= 650
                        ? "red"
                        : displayData.gasLevel >= 500
                          ? "orange"
                          : "green"
                  }
                  sublabel={
                    telemetryUnavailable
                      ? "Sensor offline"
                      : isDeviceOffline
                        ? "Last known reading"
                        : displayData.gasLevel >= 650
                          ? "Critical gas concentration"
                          : displayData.gasLevel >= 500
                            ? "Elevated gas levels"
                            : "Air quality nominal"
                  }
                />

                <FirefighterStatus status={displayData.status} />
              </div>

              {/* ROW 2: Map + Thermal History */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 flex-1 min-h-0">
                <GPSMap
                  gps={displayData.gps}
                  unitLabel={activeUnit.label}
                />

                <div className="rounded-2xl border border-slate-800/90 bg-[#111723]/90 backdrop-blur-md p-4 flex flex-col shadow-lg min-h-[280px]">
                  <div className="flex items-center justify-between mb-2 flex-shrink-0">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-slate-800/90 border border-slate-700/70 flex items-center justify-center text-orange-400">
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                          <polyline points="17 6 23 6 23 12" />
                        </svg>
                      </span>
                      <div>
                        <h2 className="text-xs font-semibold text-slate-200 uppercase tracking-[0.14em] leading-none">
                          Thermal Telemetry Trend
                        </h2>
                        <span className="text-[10px] font-mono text-slate-500">REAL-TIME EXPOSURE CURVE</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 text-[10px] font-mono">
                      <span className="flex items-center gap-1 text-emerald-400">
                        <span className="w-2 h-0.5 bg-emerald-400 inline-block" />
                        SAFE
                      </span>
                      <span className="flex items-center gap-1 text-amber-400">
                        <span className="w-2 h-0.5 bg-amber-400 inline-block" />
                        WARN
                      </span>
                      <span className="flex items-center gap-1 text-red-400">
                        <span className="w-2 h-0.5 bg-red-400 inline-block" />
                        CRIT
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 w-full">
                    <TempHistoryChart
                      data={tempHistory}
                      emptyMessage={telemetryUnavailable ? "N/A (Device offline)" : "Waiting for temperature data..."}
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      {/* ── MINIMALIST FOOTER ── */}
      <footer className="px-4 py-2 border-t border-slate-800/80 bg-[#0a0d14]/90 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
        <div className="flex items-center gap-3">
          <span>UNIT <span className="text-slate-300">{activeUnit.label}</span></span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">NODE <span className="text-orange-400">ESP32</span></span>
        </div>

        <a
          href="https://github.com/Rsmk27/A-Hacks_Power-pulse"
          target="_blank"
          rel="noreferrer"
          className="text-slate-400 hover:text-orange-400 transition-colors"
        >
          © Firefighters - Mindsprint 2k26
        </a>

        <span className="text-orange-400/90 font-semibold hidden sm:inline">FFSD</span>
      </footer>
    </div>
  );
}
