import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceArea,
} from "recharts";

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const temp = payload[0].value;
    const color = temp >= 60 ? "#f87171" : temp >= 45 ? "#fbbf24" : "#34d399";
    return (
      <div className="rounded-xl border border-slate-700/80 bg-[#0b0f17]/95 backdrop-blur-md px-3 py-2 shadow-xl">
        <p className="text-[10px] font-mono text-slate-400 mb-0.5">{label}</p>
        <p className="text-base font-mono font-bold tabular-nums" style={{ color }}>
          {temp.toFixed(1)}°C
        </p>
      </div>
    );
  }
  return null;
};

export default function TempHistoryChart({ data, emptyMessage = "Waiting for temperature data..." }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full min-h-[200px] text-slate-500 text-xs font-mono">
        <p>{emptyMessage}</p>
      </div>
    );
  }

  const displayData = data.map((point) => {
    const timeLabel = String(point.time ?? "");
    return {
      ...point,
      shortTime: timeLabel.split(" ")[0] || timeLabel,
    };
  });

  const yValues = displayData.map((point) => point.temp).filter((value) => value != null);
  const latestTemp = displayData[displayData.length - 1]?.temp;
  const peakTemp = yValues.length ? Math.max(...yValues) : null;
  const avgTemp = yValues.length ? yValues.reduce((a, b) => a + b, 0) / yValues.length : null;

  const yMinRaw = yValues.length ? Math.min(...yValues) : 35;
  const yMaxRaw = yValues.length ? Math.max(...yValues) : 65;
  const yMin = Math.max(20, Math.floor((yMinRaw - 2) / 5) * 5);
  const yMax = Math.ceil((yMaxRaw + 2) / 5) * 5;

  const xTickInterval = Math.max(0, Math.floor(displayData.length / 6));

  return (
    <div className="w-full h-full flex flex-col">
      {/* Telemetry Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-1 border-b border-slate-800/80">
        <span className="text-[11px] font-mono text-slate-400">WINDOW · LAST {displayData.length} SAMPLES</span>
        <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
          {latestTemp != null && (
            <span className="px-2 py-0.5 rounded-md bg-orange-500/10 border border-orange-500/25 text-orange-300">
              NOW {latestTemp.toFixed(1)}°C
            </span>
          )}
          {peakTemp != null && (
            <span className="px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700/70 text-slate-300">
              PEAK {peakTemp.toFixed(1)}°C
            </span>
          )}
          {avgTemp != null && (
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-slate-800/90 border border-slate-700/70 text-slate-400">
              AVG {avgTemp.toFixed(1)}°C
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={displayData} margin={{ top: 10, right: 12, left: 0, bottom: 2 }}>
            <defs>
              <linearGradient id="tempAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ff5a1f" stopOpacity={0.35} />
                <stop offset="85%" stopColor="#ff5a1f" stopOpacity={0.02} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 4" stroke="rgba(148,163,184,0.12)" vertical={false} />

            <ReferenceArea y1={45} y2={60} fill="#f59e0b" fillOpacity={0.05} />
            <ReferenceArea y1={60} y2={Math.max(65, yMax)} fill="#ef4444" fillOpacity={0.07} />

            <XAxis
              dataKey="shortTime"
              tick={{ fill: "#64748b", fontSize: 10, fontFamily: "JetBrains Mono" }}
              axisLine={{ stroke: "rgba(148,163,184,0.18)" }}
              tickLine={false}
              interval={xTickInterval}
              minTickGap={24}
            />
            <YAxis
              domain={[yMin, yMax]}
              tick={{ fill: "#64748b", fontSize: 10, fontFamily: "JetBrains Mono" }}
              axisLine={{ stroke: "rgba(148,163,184,0.18)" }}
              tickLine={false}
              tickFormatter={(v) => `${v}°`}
              width={36}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: "#475569", strokeDasharray: "3 4" }} />
            <ReferenceLine
              y={45}
              stroke="#f59e0b"
              strokeDasharray="4 4"
              strokeOpacity={0.55}
              label={{ value: "WARN", fill: "#fbbf24", fontSize: 9, fontFamily: "JetBrains Mono", position: "right" }}
            />
            <ReferenceLine
              y={60}
              stroke="#ef4444"
              strokeDasharray="4 4"
              strokeOpacity={0.65}
              label={{ value: "CRIT", fill: "#f87171", fontSize: 9, fontFamily: "JetBrains Mono", position: "right" }}
            />
            <Area
              type="monotone"
              dataKey="temp"
              stroke="#ff5a1f"
              strokeWidth={2.5}
              fill="url(#tempAreaGradient)"
              dot={false}
              activeDot={{ r: 4.5, fill: "#ff5a1f", stroke: "#0b0f17", strokeWidth: 2 }}
              isAnimationActive={true}
              animationDuration={400}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
