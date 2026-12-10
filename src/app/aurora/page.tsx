"use client";

import { ALERTS_HUB_TABS, HubTabs } from "@/components/shared/HubTabs";
import { ErrorPanel, LoadingPanel, PanelHeader, SeverityBadge } from "@/components/shared/UiPrimitives";
import { AuroraOvalPlot } from "@/components/visualization/TelemetryCharts";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";

export default function AuroraPage() {
  const { snapshot, loading, error, refresh } = useSpaceWeatherSnapshot();

  if (loading) return <LoadingPanel label="Loading NOAA OVATION auroral oval forecast..." />;
  if (error || !snapshot) return <ErrorPanel message={error ?? "Unavailable"} onRetry={refresh} />;

  const auroraAssessment = snapshot.impacts.find((i) => i.domain === "aurora");
  const aur = snapshot.aurora;

  return (
    <div className="space-y-6">
      <HubTabs tabs={ALERTS_HUB_TABS} />
      <div className="sentinel-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
            Feature 33 · Short-Term Auroral Oval Forecast
          </div>
          <h1 className="text-2xl font-semibold text-[#161817] mt-1">
            OVATION Aurora Visibility Explorer
          </h1>
        </div>
        {auroraAssessment && <SeverityBadge level={auroraAssessment.level} />}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sentinel-elevated p-4">
          <div className="text-[10px] font-mono uppercase text-[#4D6656]">Peak OVATION Probability</div>
          <div className="text-2xl font-mono text-[#161817] mt-1">
            {aur ? `${aur.maxProbability}%` : "N/A"}
          </div>
          <div className="text-xs text-[#686D66] mt-1">Modeled short-term (~30–90 min lead)</div>
        </div>
        <div className="sentinel-elevated p-4">
          <div className="text-[10px] font-mono uppercase text-[#4D6656]">Southernmost Northern Reach</div>
          <div className="text-2xl font-mono text-[#4D6656] mt-1">
            {aur?.northernPeakLat != null ? `~${aur.northernPeakLat}° N` : "Polar Only"}
          </div>
          <div className="text-xs text-[#686D66] mt-1">Points with ≥10% aurora probability</div>
        </div>
        <div className="sentinel-elevated p-4">
          <div className="text-[10px] font-mono uppercase text-[#4D6656]">Observed Planetary Kp</div>
          <div className="text-2xl font-mono text-[#161817] mt-1">
            {snapshot.current.kp ? `Kp ${snapshot.current.kp.kp.toFixed(2)}` : "N/A"}
          </div>
          <div className="text-xs text-[#686D66] mt-1">
            {snapshot.current.kp?.classification ?? "Unavailable"}
          </div>
        </div>
      </div>

      <AuroraOvalPlot aurora={aur} />

      <div className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="Viewing Limitations & Geographic Context"
          title="Understanding Auroral Visibility"
          source="NOAA SWPC OVATION"
          timestamp={aur?.forecastTime}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#686D66] leading-relaxed">
          <div className="sentinel-elevated p-4">
            <div className="font-mono text-[#4D6656] uppercase mb-1">Assessment Summary</div>
            <p>{auroraAssessment?.summary}</p>
          </div>
          <div className="sentinel-elevated p-4">
            <div className="font-mono text-[#4D6656] uppercase mb-1">Visibility Constraints</div>
            <p>
              {auroraAssessment?.limitations} Even during Kp 5–7 storms, clouds, daytime twilight, bright moonlight, and city light pollution can prevent visual sightings even when overhead particle precipitation occurs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
