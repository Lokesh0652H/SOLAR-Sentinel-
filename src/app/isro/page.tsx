"use client";

import { ExternalLink, Orbit, Radio, Satellite } from "lucide-react";
import Link from "next/link";
import { HubTabs, SOLAR_HUB_TABS } from "@/components/shared/HubTabs";
import { ErrorPanel, LoadingPanel, PanelHeader, SeverityBadge } from "@/components/shared/UiPrimitives";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";
import { ADITYA_L1_PAYLOADS, ISRO_ADITYA_L1_META } from "@/lib/isro/aditya-l1";

export default function IsroAdityaL1Page() {
  const { snapshot, loading, error, refresh } = useSpaceWeatherSnapshot();

  if (loading) return <LoadingPanel label="Loading L1 observatory telemetry & ISRO Aditya-L1 context..." />;
  if (error || !snapshot) return <ErrorPanel message={error ?? "Unavailable"} onRetry={refresh} />;

  const { current } = snapshot;
  const gpsImpact = snapshot.impacts.find((i) => i.domain === "gps");
  const radioImpact = snapshot.impacts.find((i) => i.domain === "radio");

  // Compute approximate L1-to-Earth ballistic transit time (~1.5 million km / speed)
  const windSpeed = current.solarWind?.speedKmS ?? null;
  const l1LeadMinutes = windSpeed && windSpeed > 0 ? Math.round(1_500_000 / windSpeed / 60) : null;

  return (
    <div className="space-y-6">
      <HubTabs tabs={SOLAR_HUB_TABS} />
      <div className="sentinel-panel p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#4D6656]">
            ISRO Heliophysics · Sun–Earth L1 Observatory
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={ISRO_ADITYA_L1_META.dataPortal}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#4D6656] text-white border border-[#4D6656]/40 text-xs font-mono text-[#161817] hover:bg-[#3d5245]"
            >
              ISSDC PRADAN Portal <ExternalLink className="w-3.5 h-3.5 text-[#4D6656]" />
            </a>
            <a
              href={ISRO_ADITYA_L1_META.overviewPortal}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#EFEFE9] border border-black/10 text-xs font-mono text-[#161817] hover:border-[#4D6656]/50"
            >
              ISSDC Mission Page <ExternalLink className="w-3.5 h-3.5 text-[#4D6656]" />
            </a>
          </div>
        </div>

        <h1 className="text-2xl font-semibold text-[#161817]">
          ISRO Aditya-L1 Context & Indian Low-Latitude Impact View
        </h1>
        <p className="text-sm text-[#686D66] leading-relaxed max-w-4xl">
          {ISRO_ADITYA_L1_META.mission} operates in a halo orbit around the Sun–Earth L1 Lagrange point (~1.5 million km sunward), providing continuous solar imaging and in-situ plasma/magnetic field monitoring alongside DSCOVR and SOHO.
        </p>

        <div className="p-3 rounded bg-[#C5AD8B]/10 border border-[#4D6656]/30 text-xs font-mono text-[#4D6656]">
          DATA TRANSPARENCY: {ISRO_ADITYA_L1_META.apiStatusNote}
        </div>
      </div>

      {/* Live L1 Lead-Time & Indian Equatorial / NavIC Context */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="sentinel-elevated p-4">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase text-[#4D6656]">
            <Orbit className="w-3.5 h-3.5 text-[#4D6656]" />
            L1 → Earth Ballistic Lead Time
          </div>
          <div className="text-2xl font-mono text-[#161817] mt-1">
            {l1LeadMinutes != null ? `~${l1LeadMinutes} min` : "N/A"}
          </div>
          <div className="text-xs text-[#686D66] mt-1">
            Based on live RTSW L1 wind speed ({windSpeed ? `${windSpeed.toFixed(0)} km/s` : "N/A"}) across 1.5M km.
          </div>
        </div>

        <div className="sentinel-elevated p-4">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#4D6656]">
              <Satellite className="w-3.5 h-3.5 text-[#4D6656]" />
              Low-Latitude / NavIC GNSS Context
            </span>
            {gpsImpact && <SeverityBadge level={gpsImpact.level} />}
          </div>
          <div className="text-sm font-medium text-[#161817]">
            {gpsImpact?.statusLabel ?? "Telemetry Pending"}
          </div>
          <p className="text-xs text-[#686D66] mt-1">
            India spans the Equatorial Ionization Anomaly (~10°–20° geomagnetic lat), making single-frequency GNSS & L-band links sensitive to post-sunset scintillation during geomagnetic storms.
          </p>
        </div>

        <div className="sentinel-elevated p-4">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#4D6656]">
              <Radio className="w-3.5 h-3.5 text-[#4D6656]" />
              Sunlit IST HF Radio Context
            </span>
            {radioImpact && <SeverityBadge level={radioImpact.level} />}
          </div>
          <div className="text-sm font-medium text-[#161817]">
            {radioImpact?.statusLabel ?? "Telemetry Pending"}
          </div>
          <p className="text-xs text-[#686D66] mt-1">
            GOES X-ray flux ({current.xrayFlux?.flareClass ?? "N/A"}) & D-RAP ({current.drap?.maxFrequencyMHz?.toFixed(1) ?? "N/A"} MHz) track sunlit D-region absorption across Indian & Asian longitudes.
          </p>
        </div>
      </div>

      {/* 7-Payload Matrix */}
      <div className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="7 Scientific Instruments at L1"
          title="Aditya-L1 Payload Suite & Live Sentinel Telemetry Equivalents"
          source="ISRO ISSDC / PRADAN"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ADITYA_L1_PAYLOADS.map((p) => (
            <div key={p.id} className="sentinel-elevated p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-mono font-semibold text-[#4D6656]">
                  {p.name} — {p.fullName}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#F7F7F4] border border-black/10 text-[#4D6656]">
                  {p.dataArchiveFormat}
                </span>
              </div>
              <p className="text-xs text-[#161817] leading-relaxed">{p.scienceFocus}</p>
              <div className="text-[11px] font-mono text-[#686D66] pt-1 border-t border-[rgba(145,161,135,0.12)]">
                Live Proxy in Solar Sentinel: <span className="text-[#4D6656]">{p.liveProxyInSentinel}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="sentinel-panel p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-[#686D66]">
          Explore the Sun–Earth L1 observatory position in 3D or inspect live RTSW L1 telemetry.
        </span>
        <div className="flex gap-3 font-mono">
          <Link href="/earth" className="text-[#4D6656] hover:underline">
            Open 3D Sun–Earth L1 Scene →
          </Link>
          <Link href="/solar" className="text-[#4D6656] hover:underline">
            Inspect Live L1 Solar Wind →
          </Link>
        </div>
      </div>
    </div>
  );
}
