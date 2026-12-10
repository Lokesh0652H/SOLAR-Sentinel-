"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AiAnalysisPanel } from "@/components/intelligence/AiAnalysisPanel";
import { HubTabs, SOLAR_HUB_TABS } from "@/components/shared/HubTabs";
import { ErrorPanel, LoadingPanel, PanelHeader } from "@/components/shared/UiPrimitives";
import {
  KpObservedChart,
  MagFieldChart,
  SolarWindChart,
  XrayFluxChart,
} from "@/components/visualization/TelemetryCharts";
import type {
  AIAnalysisOutput,
  KpObservation,
  MagFieldPoint,
  SolarWindPoint,
  XrayFluxPoint,
} from "@/types/space-weather";

export default function HistoryPage() {
  const [hours, setHours] = useState<24 | 72 | 168>(168);
  const [data, setData] = useState<{
    kpObserved: KpObservation[];
    solarWind: SolarWindPoint[];
    magField: MagFieldPoint[];
    xrayFlux: XrayFluxPoint[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisOutput | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const loadWindow = async (h: 24 | 72 | 168) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/history?hours=${h}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load historical datasets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = setTimeout(() => {
      void loadWindow(hours);
    }, 0);
    return () => clearTimeout(id);
  }, [hours]);

  const compareWithAi = async () => {
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          focus: "comparison",
          customPromptContext: `Analyze trends over the last ${hours} hours using observed Kp, RTSW wind, IMF Bz, and GOES X-ray datasets.`,
        }),
      });
      const json = await res.json();
      if (res.ok) setAiAnalysis(json.analysis);
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) return <LoadingPanel label={`Loading ${hours}-hour historical NOAA archives...`} />;
  if (error || !data) return <ErrorPanel message={error ?? "Unavailable"} onRetry={() => loadWindow(hours)} />;

  const peakKp = data.kpObserved.length ? Math.max(...data.kpObserved.map((k) => k.kp)) : null;
  const maxSpeed = data.solarWind.length
    ? Math.max(...data.solarWind.map((w) => w.speedKmS ?? 0))
    : null;
  const minBz = data.magField.length
    ? Math.min(...data.magField.map((m) => m.bz ?? 0))
    : null;

  // Side-by-side 24h comparison: last 8 Kp bins (24h) vs preceding 8 Kp bins (24–48h ago)
  const latest8 = data.kpObserved.slice(-8);
  const prior8 = data.kpObserved.slice(-16, -8);
  const sideBySideKp = latest8.map((curr, idx) => ({
    slot: `Bin ${idx + 1} (${idx * 3}h)`,
    current24h: curr.kp,
    previous24h: prior8[idx]?.kp ?? null,
  }));

  return (
    <div className="space-y-6">
      <HubTabs tabs={SOLAR_HUB_TABS} />
      <div className="sentinel-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
            Features 10 & 34 · Historical Comparison & Analytics
          </div>
          <h1 className="text-2xl font-semibold text-[#161817] mt-1">
            Historical Telemetry & Activity Window Comparison
          </h1>
        </div>
        <div className="flex gap-2">
          {([24, 72, 168] as const).map((h) => (
            <button
              key={h}
              onClick={() => setHours(h)}
              className={`px-3 py-1.5 rounded text-xs font-mono cursor-pointer ${
                hours === h
                  ? "bg-[#4D6656] text-white border border-[#4D6656]/50"
                  : "bg-[#F7F7F4] text-[#686D66] border border-black/10"
              }`}
            >
              {h === 24 ? "Last 24 Hours" : h === 72 ? "Last 72 Hours" : "Last 7 Days"}
            </button>
          ))}
        </div>
      </div>

      <div className="sentinel-panel p-4">
        <PanelHeader
          eyebrow={`${hours}-Hour Window Statistics`}
          title="Observed Extremes in Selected Window"
          source="NOAA SWPC Historical Buffer"
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono">
          <div className="sentinel-elevated p-3.5">
            <div className="text-[#4D6656]">PEAK KP INDEX</div>
            <div className="text-xl text-[#161817] mt-1">{peakKp != null ? peakKp.toFixed(2) : "N/A"}</div>
          </div>
          <div className="sentinel-elevated p-3.5">
            <div className="text-[#4D6656]">PEAK SOLAR WIND</div>
            <div className="text-xl text-[#4D6656] mt-1">{maxSpeed != null ? `${maxSpeed.toFixed(0)} km/s` : "N/A"}</div>
          </div>
          <div className="sentinel-elevated p-3.5">
            <div className="text-[#4D6656]">DEEPEST SOUTHWARD BZ</div>
            <div className="text-xl text-[#A97851] mt-1">{minBz != null ? `${minBz.toFixed(2)} nT` : "N/A"}</div>
          </div>
        </div>
      </div>

      {sideBySideKp.length > 0 && (
        <div className="sentinel-panel p-5">
          <PanelHeader
            eyebrow="Side-by-Side Period Comparison"
            title="Planetary Kp: Latest 24 Hours vs. Prior 24 Hours"
            source="NOAA SWPC Planetary K-Index"
            cadenceNote="3-hour aligned bins comparing recent geomagnetic trend against prior 24h"
          />
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sideBySideKp} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid stroke="rgba(22,24,23,0.06)" vertical={false} />
                <XAxis dataKey="slot" stroke="#686D66" fontSize={10} tickLine={false} />
                <YAxis domain={[0, 9]} stroke="#686D66" fontSize={10} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line type="monotone" dataKey="current24h" name="Latest 24h Kp" stroke="#4D6656" strokeWidth={2.2} isAnimationActive={false} />
                <Line type="monotone" dataKey="previous24h" name="Prior 24h Kp" stroke="#B88A44" strokeWidth={1.8} strokeDasharray="4 4" isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <KpObservedChart data={data.kpObserved} title={`Planetary Kp (${hours}h Window)`} />
        <XrayFluxChart data={data.xrayFlux} />
        <SolarWindChart data={data.solarWind} />
        <MagFieldChart data={data.magField} />
      </div>

      <AiAnalysisPanel
        analysis={aiAnalysis}
        loading={aiLoading}
        error={null}
        onTrigger={compareWithAi}
        triggerLabel={`Summarize ${hours}h Window Differences`}
      />
    </div>
  );
}
