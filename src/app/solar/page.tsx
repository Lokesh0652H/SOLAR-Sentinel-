"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HubTabs, SOLAR_HUB_TABS } from "@/components/shared/HubTabs";
import { ErrorPanel, LoadingPanel, PanelHeader } from "@/components/shared/UiPrimitives";
import {
  MagFieldChart,
  SolarWindChart,
  XrayFluxChart,
} from "@/components/visualization/TelemetryCharts";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";

export default function SolarActivityPage() {
  const { snapshot, loading, error, refresh } = useSpaceWeatherSnapshot();

  if (loading) return <LoadingPanel label="Loading solar plasma, IMF, and GOES X-ray telemetry..." />;
  if (error || !snapshot) {
    return <ErrorPanel message={error ?? "Solar telemetry unavailable."} onRetry={refresh} />;
  }

  const { current, series, events } = snapshot;

  return (
    <div className="space-y-6">
      <HubTabs tabs={SOLAR_HUB_TABS} />
      <div className="sentinel-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
            Module A & B · Heliospheric Telemetry
          </div>
          <h1 className="text-2xl font-semibold text-[#161817] mt-1">
            Solar Activity, Solar Wind & GOES X-Ray Feeds
          </h1>
        </div>
        <Link
          href="/solar/events"
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-[#4D6656] text-white border border-[#C5AD8B]/35 text-xs font-mono text-[#161817] hover:bg-[#3d5245]"
        >
          Open Flare & CME Timeline <ArrowRight className="w-3.5 h-3.5 text-[#4D6656]" />
        </Link>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="sentinel-elevated p-4">
          <div className="text-[10px] font-mono uppercase text-[#4D6656]">L1 Wind Speed</div>
          <div className="text-xl font-mono text-[#161817] mt-1">
            {current.solarWind?.speedKmS?.toFixed(1) ?? "N/A"} km/s
          </div>
          <div className="text-xs text-[#686D66] mt-1">
            Temp: {current.solarWind?.temperatureK ? `${Math.round(current.solarWind.temperatureK).toLocaleString()} K` : "N/A"}
          </div>
        </div>
        <div className="sentinel-elevated p-4">
          <div className="text-[10px] font-mono uppercase text-[#4D6656]">Proton Density</div>
          <div className="text-xl font-mono text-[#161817] mt-1">
            {current.solarWind?.densityPerCm3?.toFixed(2) ?? "N/A"} p/cm³
          </div>
          <div className="text-xs text-[#686D66] mt-1">Source: {current.solarWind?.source ?? "RTSW"}</div>
        </div>
        <div className="sentinel-elevated p-4">
          <div className="text-[10px] font-mono uppercase text-[#4D6656]">IMF Bt / Bz</div>
          <div className="text-xl font-mono text-[#161817] mt-1">
            {current.magField?.bt?.toFixed(2) ?? "N/A"} / {current.magField?.bz?.toFixed(2) ?? "N/A"} nT
          </div>
          <div className="text-xs text-[#4D6656] mt-1">
            {(current.magField?.bz ?? 0) < -5
              ? "Southward Bz favors reconnection"
              : "Neutral/Northward IMF orientation"}
          </div>
        </div>
        <div className="sentinel-elevated p-4">
          <div className="text-[10px] font-mono uppercase text-[#4D6656]">GOES &gt;=10 MeV Protons</div>
          <div className="text-xl font-mono text-[#161817] mt-1">
            {current.protonFlux10MeV ? `${current.protonFlux10MeV.flux.toFixed(3)} pfu` : "N/A"}
          </div>
          <div className="text-xs text-[#686D66] mt-1">
            7-Day Flares Detected: {events.flares.length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SolarWindChart data={series.solarWind} />
        <MagFieldChart data={series.magField} />
      </div>

      <XrayFluxChart data={series.xrayFlux} />

      <div className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="Scientific Interpretation"
          title="Why Southward IMF Bz & Fast Solar Wind Matter"
          source="NOAA SWPC Physical Principles"
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#686D66] leading-relaxed">
          <div className="sentinel-elevated p-3.5">
            <div className="text-[#4D6656] font-mono uppercase mb-1">1. Solar Wind Speed & Density</div>
            Fast streams (&gt;550 km/s) from coronal holes or CMEs compress Earth&apos;s dayside magnetopause, increasing dynamic pressure and feeding magnetospheric convection.
          </div>
          <div className="sentinel-elevated p-3.5">
            <div className="text-[#4D6656] font-mono uppercase mb-1">2. Negative (Southward) Bz</div>
            When the interplanetary magnetic field points southward (Bz &lt; 0), it opposes Earth&apos;s northward dayside field and triggers magnetic reconnection, efficiently coupling solar wind energy into geomagnetic storms.
          </div>
          <div className="sentinel-elevated p-3.5">
            <div className="text-[#4D6656] font-mono uppercase mb-1">3. GOES X-Ray Thresholds</div>
            M-class (≥10⁻⁵ W/m²) and X-class (≥10⁻⁴ W/m²) flares ionize the sunlit D-region ionosphere within ~8 minutes, potentially causing HF radio blackouts.
          </div>
        </div>
      </div>
    </div>
  );
}
