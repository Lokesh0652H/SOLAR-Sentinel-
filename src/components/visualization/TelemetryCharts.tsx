"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyPanel, PanelHeader } from "@/components/shared/UiPrimitives";
import type {
  AuroraForecast,
  EnlilTimeSeriesPoint,
  KpForecastPoint,
  KpObservation,
  MagFieldPoint,
  SolarWindPoint,
  XrayFluxPoint,
} from "@/types/space-weather";

function shortUtc(ts: string): string {
  try {
    const d = new Date(ts);
    return `${String(d.getUTCMonth() + 1).padStart(2, "0")}/${String(d.getUTCDate()).padStart(2, "0")} ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
  } catch {
    return ts.slice(5, 16);
  }
}

const TOOLTIP_STYLE = {
  backgroundColor: "#141614",
  border: "1px solid rgba(255, 255, 255, 0.12)",
  borderRadius: "10px",
  fontSize: "11px",
  fontFamily: "var(--font-geist-mono), monospace",
  color: "#EAE5D9",
};

function kpBarColor(kp: number): string {
  if (kp >= 8) return "#B84339";
  if (kp >= 6) return "#B4643E";
  if (kp >= 5) return "#C7862B";
  if (kp >= 4) return "#B88A44";
  return "#4D6656";
}

export function KpObservedChart({
  data,
  title = "Observed Planetary Kp Index (3-Hour Cadence)",
}: {
  data: KpObservation[];
  title?: string;
}) {
  if (!data.length) return <EmptyPanel message="Observed Kp telemetry unavailable." />;

  const chartData = data.slice(-36).map((d) => ({
    time: shortUtc(d.timestamp),
    fullUtc: d.timestamp,
    kp: d.kp,
    scale: d.noaaScale,
  }));

  return (
    <div className="sentinel-panel p-4">
      <PanelHeader
        eyebrow="Geomagnetic Activity"
        title={title}
        source="NOAA SWPC Planetary K-Index"
        timestamp={data.at(-1)?.timestamp}
        cadenceNote="Official NOAA cadence: updates every 3 hours (global magnetometer network)"
      />
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
            <CartesianGrid stroke="rgba(22,24,23,0.06)" vertical={false} />
            <XAxis dataKey="time" stroke="#686D66" fontSize={10} tickLine={false} minTickGap={22} />
            <YAxis domain={[0, 9]} ticks={[0, 3, 5, 7, 9]} stroke="#686D66" fontSize={10} tickLine={false} />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(value) => [`Kp ${Number(value ?? 0).toFixed(2)}`, "Observed Kp"]}
            />
            <ReferenceLine y={5} stroke="#C7862B" strokeDasharray="3 3" label={{ value: "G1 Storm (Kp 5)", fill: "#9E5C1E", fontSize: 10, position: "insideTopLeft" }} />
            <Bar dataKey="kp" radius={[2, 2, 0, 0]} isAnimationActive={false}>
              {chartData.map((entry, idx) => (
                <Cell key={`kp-${idx}`} fill={kpBarColor(entry.kp)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function KpForecastChart({
  data,
}: {
  data: KpForecastPoint[];
}) {
  if (!data.length) return <EmptyPanel message="NOAA Kp forecast unavailable." />;

  const chartData = data.slice(-40).map((d) => ({
    time: shortUtc(d.timestamp),
    observed: d.observedType === "observed" ? d.kp : null,
    estimated: d.observedType === "estimated" ? d.kp : null,
    predicted: d.observedType === "predicted" ? d.kp : null,
  }));

  return (
    <div className="sentinel-panel p-4">
      <PanelHeader
        eyebrow="Official Forecast vs Observed"
        title="NOAA 3-Day Planetary Kp Forecast (kp)"
        source="NOAA SWPC Kp Forecast"
        timestamp={data.at(-1)?.timestamp}
        cadenceNote="3-hour forecast bins · refreshed every 5 min from NOAA SWPC"
      />
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
            <CartesianGrid stroke="rgba(22,24,23,0.06)" vertical={false} />
            <XAxis dataKey="time" stroke="#686D66" fontSize={10} tickLine={false} minTickGap={20} />
            <YAxis domain={[0, 9]} stroke="#686D66" fontSize={10} tickLine={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: "11px", color: "#686D66" }} />
            <ReferenceLine y={5} stroke="#C7862B" strokeDasharray="3 3" />
            <Bar dataKey="observed" name="Observed Kp" fill="#4D6656" isAnimationActive={false} />
            <Bar dataKey="estimated" name="Estimated Kp" fill="#7A9482" isAnimationActive={false} />
            <Bar dataKey="predicted" name="Official Predicted Kp" fill="#B88A44" isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function SolarWindChart({ data }: { data: SolarWindPoint[] }) {
  if (!data.length) return <EmptyPanel message="Solar wind plasma telemetry unavailable." />;

  const chartData = data.map((d) => ({
    time: shortUtc(d.timestamp),
    speed: d.speedKmS,
    density: d.densityPerCm3,
  }));

  return (
    <div className="sentinel-panel p-4">
      <PanelHeader
        eyebrow="L1 Solar Wind Plasma"
        title="Bulk Speed (km/s) & Proton Density (p/cm³)"
        source={`NOAA RTSW (${data.at(-1)?.source ?? "DSCOVR/ACE"})`}
        timestamp={data.at(-1)?.timestamp}
        cadenceNote="L1 satellite stream: 1-minute averages · UI synced every 30s"
      />
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 8, right: 10, left: -8, bottom: 4 }}>
            <CartesianGrid stroke="rgba(22,24,23,0.06)" vertical={false} />
            <XAxis dataKey="time" stroke="#686D66" fontSize={10} tickLine={false} minTickGap={28} />
            <YAxis yAxisId="speed" stroke="#4D6656" fontSize={10} tickLine={false} unit=" km/s" width={62} />
            <YAxis yAxisId="density" orientation="right" stroke="#8C6223" fontSize={10} tickLine={false} unit=" /cm³" width={54} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            <Line yAxisId="speed" type="monotone" dataKey="speed" name="Speed (km/s)" stroke="#4D6656" strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line yAxisId="density" type="monotone" dataKey="density" name="Density (p/cm³)" stroke="#B88A44" strokeWidth={1.6} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function MagFieldChart({ data }: { data: MagFieldPoint[] }) {
  if (!data.length) return <EmptyPanel message="IMF magnetic field telemetry unavailable." />;

  const chartData = data.map((d) => ({
    time: shortUtc(d.timestamp),
    bt: d.bt,
    bz: d.bz,
  }));

  return (
    <div className="sentinel-panel p-4">
      <PanelHeader
        eyebrow="Interplanetary Magnetic Field"
        title="Total Bt & North/South Bz (nT)"
        source={`NOAA RTSW (${data.at(-1)?.source ?? "DSCOVR/ACE"})`}
        timestamp={data.at(-1)?.timestamp}
        cadenceNote="L1 magnetometer stream: 1-minute averages · UI synced every 30s"
      />
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
            <CartesianGrid stroke="rgba(22,24,23,0.06)" vertical={false} />
            <XAxis dataKey="time" stroke="#686D66" fontSize={10} tickLine={false} minTickGap={28} />
            <YAxis stroke="#686D66" fontSize={10} tickLine={false} unit=" nT" />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            <ReferenceLine y={0} stroke="rgba(22,24,23,0.18)" />
            <ReferenceLine y={-10} stroke="#B4643E" strokeDasharray="3 3" label={{ value: "Southward Bz (-10 nT)", fill: "#B4643E", fontSize: 10 }} />
            <Line type="monotone" dataKey="bt" name="Bt Total (nT)" stroke="#161817" strokeWidth={1.6} dot={false} isAnimationActive={false} />
            <Line type="monotone" dataKey="bz" name="Bz GSM/GSE (nT)" stroke="#B4643E" strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function XrayFluxChart({ data }: { data: XrayFluxPoint[] }) {
  if (!data.length) return <EmptyPanel message="GOES X-ray flux telemetry unavailable." />;

  const chartData = data
    .filter((d) => d.fluxLong !== null && d.fluxLong > 0)
    .map((d) => ({
      time: shortUtc(d.timestamp),
      logLong: Number(Math.log10(d.fluxLong!).toFixed(2)),
      rawLong: d.fluxLong,
      flareClass: d.flareClass,
    }));

  return (
    <div className="sentinel-panel p-4">
      <PanelHeader
        eyebrow="GOES Primary XRS (0.1–0.8 nm)"
        title="Solar X-Ray Flux (log₁₀ W/m²)"
        source={`NOAA GOES-${data.at(-1)?.satellite ?? 18}`}
        timestamp={data.at(-1)?.timestamp}
        cadenceNote="Geostationary X-ray sensor: 1-minute cadence · UI synced every 30s"
      />
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
            <CartesianGrid stroke="rgba(22,24,23,0.06)" vertical={false} />
            <XAxis dataKey="time" stroke="#686D66" fontSize={10} tickLine={false} minTickGap={28} />
            <YAxis
              domain={[-8, -3]}
              ticks={[-8, -7, -6, -5, -4, -3]}
              tickFormatter={(v) =>
                v === -7 ? "B" : v === -6 ? "C" : v === -5 ? "M" : v === -4 ? "X" : `1e${v}`
              }
              stroke="#686D66"
              fontSize={10}
              tickLine={false}
            />
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(_val, _name, item) => [
                `${item?.payload?.flareClass ?? ""} (${Number(item?.payload?.rawLong ?? 0).toExponential(2)} W/m²)`,
                "0.1–0.8 nm Flux",
              ]}
            />
            <ReferenceLine y={-5} stroke="#C7862B" strokeDasharray="3 3" label={{ value: "M1 (R1)", fill: "#9E5C1E", fontSize: 10 }} />
            <ReferenceLine y={-4} stroke="#B84339" strokeDasharray="3 3" label={{ value: "X1 (R3)", fill: "#9E2F26", fontSize: 10 }} />
            <Area
              type="monotone"
              dataKey="logLong"
              stroke="#9E5C1E"
              fill="rgba(199, 134, 43, 0.14)"
              strokeWidth={1.8}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function EnlilChart({ data }: { data: EnlilTimeSeriesPoint[] }) {
  if (!data.length) return <EmptyPanel message="WSA-Enlil model series unavailable." />;

  const chartData = data.map((d) => ({
    time: shortUtc(d.timestamp),
    speed: Math.round(d.speedKmS),
    density: Number(d.densityPerCm3.toFixed(2)),
  }));

  return (
    <div className="sentinel-panel p-4">
      <PanelHeader
        eyebrow="WSA-Enlil Model Output"
        title="Modeled Ambient & CME Stream Speed at Earth (km/s)"
        source="NOAA SWPC WSA-Enlil Time Series"
        timestamp={data[0]?.timestamp}
        cadenceNote="Heliospheric MHD model forecast · updates per NOAA model run"
      />
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 8, right: 12, left: -8, bottom: 4 }}>
            <CartesianGrid stroke="rgba(22,24,23,0.06)" vertical={false} />
            <XAxis dataKey="time" stroke="#686D66" fontSize={10} tickLine={false} minTickGap={26} />
            <YAxis yAxisId="s" stroke="#9E5C1E" fontSize={10} tickLine={false} unit=" km/s" width={62} />
            <YAxis yAxisId="d" orientation="right" stroke="#4D6656" fontSize={10} tickLine={false} unit=" /cm³" width={54} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            <Line yAxisId="s" type="monotone" dataKey="speed" name="Modeled Speed (km/s)" stroke="#C7862B" strokeWidth={1.8} dot={false} isAnimationActive={false} />
            <Line yAxisId="d" type="monotone" dataKey="density" name="Modeled Density (/cm³)" stroke="#4D6656" strokeWidth={1.5} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// Simplified equirectangular continent paths in (lon: [-180..180], -lat: [-90..90]) SVG coordinates
const WORLD_CONTINENT_PATHS = [
  // North America
  "M -168 -66 L -140 -70 L -115 -68 L -95 -70 L -75 -62 L -56 -52 L -66 -44 L -81 -30 L -84 -21 L -96 -18 L -105 -20 L -112 -28 L -124 -40 L -130 -54 L -152 -60 Z",
  // Greenland
  "M -52 -60 L -22 -70 L -18 -81 L -44 -82 L -60 -74 Z",
  // South America
  "M -80 -10 L -62 -10 L -35 5 L -38 22 L -54 34 L -68 54 L -75 45 L -71 20 L -81 5 Z",
  // Europe
  "M -10 -36 L 8 -38 L 28 -42 L 42 -54 L 30 -70 L 12 -70 L 4 -60 L -8 -56 Z",
  // Africa
  "M -17 -14 L -6 -35 L 12 -36 L 32 -31 L 43 -12 L 50 -10 L 40 12 L 28 34 L 18 34 L 12 10 L -8 5 L -17 -14 Z",
  // Asia + India
  "M 30 -42 L 60 -42 L 70 -72 L 105 -75 L 140 -70 L 175 -66 L 160 -52 L 140 -36 L 122 -22 L 108 -10 L 96 -18 L 80 -8 L 77 -22 L 68 -24 L 54 -25 L 36 -30 Z",
  // Australia
  "M 114 22 L 130 12 L 144 12 L 153 26 L 148 38 L 132 36 L 116 32 Z",
  // Antarctica
  "M -180 70 L -90 66 L 0 68 L 90 66 L 180 70 L 180 90 L -180 90 Z",
];

export function AuroraOvalPlot({ aurora }: { aurora: AuroraForecast | null }) {
  if (!aurora || aurora.coordinates.length === 0) {
    return <EmptyPanel message="OVATION aurora coordinates unavailable." />;
  }

  return (
    <div className="sentinel-panel p-4">
      <PanelHeader
        eyebrow="OVATION Short-Term Forecast · Equirectangular Projection"
        title="Global Auroral Oval Probability Map"
        source="NOAA SWPC OVATION Latest"
        timestamp={aurora.forecastTime}
        cadenceNote="Short-term oval model (~30–90 min lead) · updates every 5 min"
      />
      <div className="relative w-full bg-[#111510] border border-[rgba(145,161,135,0.16)] rounded-[2px] overflow-hidden">
        <svg viewBox="-180 -90 360 180" className="w-full h-72 block" preserveAspectRatio="xMidYMid meet">
          {/* Lat/Lon Graticule */}
          {[-120, -60, 0, 60, 120].map((lon) => (
            <line
              key={`lon-${lon}`}
              x1={lon}
              y1={-90}
              x2={lon}
              y2={90}
              stroke="rgba(145,161,135,0.12)"
              strokeWidth={0.4}
            />
          ))}
          {[-60, -30, 0, 30, 60].map((lat) => (
            <line
              key={`lat-${lat}`}
              x1={-180}
              y1={lat}
              x2={180}
              y2={lat}
              stroke={lat === 0 ? "rgba(197,173,139,0.22)" : "rgba(145,161,135,0.12)"}
              strokeWidth={lat === 0 ? 0.6 : 0.4}
            />
          ))}

          {/* Continent Outlines */}
          {WORLD_CONTINENT_PATHS.map((d, i) => (
            <path
              key={i}
              d={d}
              fill="#252D23"
              stroke="rgba(145,161,135,0.35)"
              strokeWidth={0.5}
            />
          ))}

          {/* OVATION Aurora Probability Cells */}
          {aurora.coordinates.map((pt, idx) => {
            const color =
              pt.probability >= 60
                ? "#D6A65C"
                : pt.probability >= 30
                  ? "#C5AD8B"
                  : "#91A187";
            const opacity = Math.min(0.88, 0.25 + pt.probability / 100);
            const r = pt.probability >= 60 ? 2.1 : 1.5;
            return (
              <circle
                key={idx}
                cx={pt.lon}
                cy={-pt.lat}
                r={r}
                fill={color}
                fillOpacity={opacity}
              />
            );
          })}
        </svg>

        <div className="px-3 py-2 border-t border-[rgba(145,161,135,0.16)] bg-[#151A14] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#AAA99A]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#91A187]" /> 5–29% Low
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#C5AD8B]" /> 30–59% Moderate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#D6A65C]" /> 60%+ High
            </span>
          </div>
          <span>Equatorial Reach: ~{aurora.northernPeakLat ?? "Polar"}° N</span>
        </div>
      </div>
    </div>
  );
}
