"use client";

import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ErrorPanel, LoadingPanel, PanelHeader, SeverityBadge } from "@/components/shared/UiPrimitives";
import {
  KpObservedChart,
  MagFieldChart,
  SolarWindChart,
  XrayFluxChart,
} from "@/components/visualization/TelemetryCharts";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";
import type { ImpactDomainId } from "@/types/space-weather";

export default function ImpactDomainDetailPage() {
  const params = useParams<{ domain: string }>();
  const domain = params.domain as ImpactDomainId;
  const { snapshot, loading, error, refresh } = useSpaceWeatherSnapshot();

  if (loading) return <LoadingPanel label={`Loading ${domain} impact telemetry...`} />;
  if (error || !snapshot) return <ErrorPanel message={error ?? "Unavailable"} onRetry={refresh} />;

  const assessment = snapshot.impacts.find((i) => i.domain === domain);
  if (!assessment) {
    return (
      <div className="space-y-4">
        <Link href="/impacts" className="inline-flex items-center gap-1.5 text-xs font-mono text-[#4D6656]">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Impact Matrix
        </Link>
        <ErrorPanel title="Unknown Impact Domain" message={`Domain '${domain}' is not defined.`} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/impacts" className="inline-flex items-center gap-1.5 text-xs font-mono text-[#4D6656] hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Six-Domain Impact Matrix
        </Link>
        <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
          {(["gps", "satellites", "radio", "aviation", "power", "aurora"] as const).map((d) => (
            <Link
              key={d}
              href={`/impacts/${d}`}
              className={`px-2.5 py-1 rounded uppercase ${
                d === domain
                  ? "bg-[#4D6656] text-white border border-[#4D6656]/50"
                  : "bg-white text-[#686D66] border border-black/8"
              }`}
            >
              {d}
            </Link>
          ))}
        </div>
      </div>

      <div className="sentinel-panel p-6 space-y-4">
        <PanelHeader
          eyebrow={`Impact Intelligence · ${domain.toUpperCase()}`}
          title={assessment.title}
          source={`Deterministic Rules Engine · Confidence: ${assessment.confidence}`}
          timestamp={snapshot.generatedAt}
          rightSlot={<SeverityBadge level={assessment.level} />}
        />

        <div className="sentinel-sandstone-card p-4">
          <div className="text-xs font-mono text-[#4D6656] uppercase mb-1">
            {assessment.statusLabel}
          </div>
          <p className="text-sm text-[#161817] leading-relaxed">{assessment.summary}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="sentinel-elevated p-4">
            <div className="font-mono uppercase text-[#4D6656] mb-1">Scientific Limitations</div>
            <p className="text-[#686D66] leading-relaxed">{assessment.limitations}</p>
          </div>
          <div className="sentinel-elevated p-4">
            <div className="font-mono uppercase text-[#4D6656] mb-1">Key Indicators to Monitor</div>
            <p className="text-[#161817] leading-relaxed">{assessment.whatToMonitor}</p>
          </div>
        </div>

        {domain === "radio" && snapshot.current.drap && (
          <div className="p-4 rounded bg-[#F7F7F4] border border-black/10 text-xs font-mono">
            <div className="text-[#4D6656] uppercase mb-1">NOAA D-RAP Absorption Telemetry</div>
            <div className="text-[#161817]">{snapshot.current.drap.statusNote}</div>
            <div className="text-[#686D66] mt-1">
              Max Freq: {snapshot.current.drap.maxFrequencyMHz?.toFixed(1) ?? "N/A"} MHz · Active Cells:{" "}
              {snapshot.current.drap.affectedCells} · Valid UTC: {snapshot.current.drap.validAt ?? "N/A"}
            </div>
          </div>
        )}

        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#4D6656] mb-2">
            Supporting Evidence Citations ({assessment.evidence.length})
          </div>
          <div className="space-y-2">
            {assessment.evidence.map((ev, idx) => (
              <div
                key={idx}
                className="p-3 rounded bg-[#F7F7F4] border border-black/8 flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
              >
                <div>
                  <span className="text-[#4D6656]">{ev.indicator}:</span>{" "}
                  <span className="text-[#161817]">{ev.value}</span>
                  <div className="text-[#686D66] text-[11px] mt-0.5">
                    {ev.source} · {ev.timestamp}
                  </div>
                </div>
                <a
                  href={ev.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#4D6656] hover:underline"
                >
                  Source <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Supporting Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {(domain === "gps" || domain === "power" || domain === "aurora") && (
          <>
            <KpObservedChart data={snapshot.series.kpObserved} />
            <MagFieldChart data={snapshot.series.magField} />
          </>
        )}
        {domain === "satellites" && (
          <>
            <SolarWindChart data={snapshot.series.solarWind} />
            <KpObservedChart data={snapshot.series.kpObserved} />
          </>
        )}
        {(domain === "radio" || domain === "aviation") && (
          <>
            <XrayFluxChart data={snapshot.series.xrayFlux} />
            <KpObservedChart data={snapshot.series.kpObserved} />
          </>
        )}
      </div>
    </div>
  );
}
