"use client";

import { ExternalLink } from "lucide-react";
import { ALERTS_HUB_TABS, HubTabs } from "@/components/shared/HubTabs";
import { EmptyPanel, ErrorPanel, LoadingPanel, PanelHeader } from "@/components/shared/UiPrimitives";
import { EnlilChart, KpForecastChart } from "@/components/visualization/TelemetryCharts";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";

export default function ForecastPage() {
  const { snapshot, loading, error, refresh } = useSpaceWeatherSnapshot();

  if (loading) return <LoadingPanel label="Loading NOAA 3-day forecasts & WSA-Enlil model series..." />;
  if (error || !snapshot) return <ErrorPanel message={error ?? "Unavailable"} onRetry={refresh} />;

  const cmesWithEnlil = snapshot.events.cmes.filter((c) => c.enlilPredictions.length > 0);

  return (
    <div className="space-y-6">
      <HubTabs tabs={ALERTS_HUB_TABS} />
      <div className="sentinel-panel p-5">
        <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
          Module G · Official Forecasts & CME Propagation Models
        </div>
        <h1 className="text-2xl font-semibold text-[#161817] mt-1">
          3-Day Planetary Kp Forecast & WSA-Enlil CME Propagation
        </h1>
        <p className="text-xs text-[#686D66] mt-1.5">
          Observed measurements and official model forecasts are plotted separately with explicit uncertainty and source attribution.
        </p>
      </div>

      {/* 3-Day NOAA R/S/G Scales */}
      <div className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="NOAA Space Weather Scales Outlook"
          title="Current & 3-Day R (Radio), S (Radiation), G (Geomagnetic) Outlook"
          source="NOAA SWPC noaa-scales.json"
          timestamp={snapshot.generatedAt}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {snapshot.noaaScaleForecast.map((day) => (
            <div key={day.dayOffset} className="sentinel-elevated p-4 text-xs font-mono space-y-2">
              <div className="text-[#4D6656] uppercase">
                {day.dayOffset === 0 ? "Current Observed" : `Forecast Day +${day.dayOffset}`} · {day.dateStamp}
              </div>
              <div className="flex justify-between">
                <span className="text-[#686D66]">R (Radio):</span>
                <span className="text-[#161817]">
                  R{day.r.scale ?? 0} ({day.r.text ?? "none"}) {day.r.minorProb != null ? `· ${day.r.minorProb}%` : ""}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#686D66]">S (Radiation):</span>
                <span className="text-[#161817]">
                  S{day.s.scale ?? 0} ({day.s.text ?? "none"}) {day.s.prob != null ? `· ${day.s.prob}%` : ""}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#686D66]">G (Geomagnetic):</span>
                <span className="text-[#161817]">
                  G{day.g.scale ?? 0} ({day.g.text ?? "none"})
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <KpForecastChart data={snapshot.series.kpForecast} />
        <EnlilChart data={snapshot.series.enlil} />
      </div>

      {/* DONKI WSA-Enlil CME Arrival Table */}
      <div className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="Feature 32 · CME Propagation Intelligence"
          title="Official NASA DONKI WSA-Enlil Arrival Estimates"
          source="NASA CCMC DONKI"
        />
        {cmesWithEnlil.length === 0 ? (
          <EmptyPanel message="No active WSA-Enlil CME arrival predictions found in the current 14-day DONKI catalog." />
        ) : (
          <div className="space-y-3">
            {cmesWithEnlil.map((cme) => (
              <div key={cme.id} className="sentinel-elevated p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="text-sm font-mono text-[#161817]">{cme.id}</div>
                  <a href={cme.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-mono text-[#4D6656] hover:underline">
                    DONKI Analysis <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="text-xs text-[#686D66] mb-2">
                  Speed: {cme.speedKmS ?? "N/A"} km/s · Half-Angle: {cme.halfAngleDeg ?? "N/A"}° · Source: {cme.sourceLocation || "Solar disk"}
                </div>
                {cme.enlilPredictions.map((pred, idx) => (
                  <div key={idx} className="p-2.5 rounded bg-[#F7F7F4] border border-black/8 text-xs font-mono text-[#161817] flex flex-wrap gap-4">
                    <span>Est. Shock Arrival: {pred.estimatedShockArrivalTime ?? "Glancing/Non-impact"}</span>
                    <span>Earth Glancing Blow: {pred.isEarthGB ? "Yes" : "No"}</span>
                    <span>Modeled Kp Range: {[pred.kp90, pred.kp135, pred.kp180].filter((v) => v !== null).join("–") || "N/A"}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
