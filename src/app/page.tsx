"use client";

import { ArrowRight, ExternalLink, FileText, Radio, ShieldAlert, Sparkles } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { SpaceSceneWrapper } from "@/components/earth/SpaceSceneWrapper";
import { AiAnalysisPanel } from "@/components/intelligence/AiAnalysisPanel";
import { GlossaryTooltip } from "@/components/shared/GlossaryTerm";
import { PdfExportButton } from "@/components/shared/PdfExportButton";
import {
  ErrorPanel,
  LoadingPanel,
  PanelHeader,
  SeverityBadge,
} from "@/components/shared/UiPrimitives";
import {
  KpObservedChart,
  MagFieldChart,
  SolarWindChart,
  XrayFluxChart,
} from "@/components/visualization/TelemetryCharts";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";
import type { AIAnalysisOutput } from "@/types/space-weather";

export default function DashboardPage() {
  const { snapshot, loading, error, refresh } = useSpaceWeatherSnapshot();
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisOutput | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const autoTriggeredRef = useRef(false);

  const runAnalysis = useCallback(async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ focus: "overview" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Analysis failed");
      setAiAnalysis(json.analysis);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to synthesize intelligence");
    } finally {
      setAiLoading(false);
    }
  }, []);

  useEffect(() => {
    if (snapshot && !autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      const id = setTimeout(() => {
        void runAnalysis();
      }, 0);
      return () => clearTimeout(id);
    }
  }, [snapshot, runAnalysis]);

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingPanel label="Synchronizing live NOAA SWPC & NASA DONKI telemetry..." />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <LoadingPanel />
          <LoadingPanel />
        </div>
      </div>
    );
  }

  if (error || !snapshot) {
    return (
      <ErrorPanel
        title="Mission Telemetry Unavailable"
        message={error ?? "Unable to reach NOAA/NASA telemetry services."}
        onRetry={refresh}
      />
    );
  }

  const { current, series, events, impacts } = snapshot;

  return (
    <div className="space-y-6">
      {/* Minimal Bento Mission Greeting Header (Reference #2 inspired) */}
      <section className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pt-1">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl lg:text-3xl font-semibold tracking-tight text-[#161817]">
              Overview
            </h1>
            <SeverityBadge level={snapshot.overallSeverity} />
            <span className="text-[11px] font-mono text-[#686D66]">
              R{current.noaaScales?.r.scale ?? "0"} · S{current.noaaScales?.s.scale ?? "0"} · G{current.noaaScales?.g.scale ?? "0"}
            </span>
          </div>
          <p className="text-sm text-[#686D66]">
            {snapshot.overallHeadline} — live NOAA SWPC, NASA DONKI & ISRO L1 context.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <PdfExportButton
            title="Mission Overview Intelligence Report"
            snapshot={snapshot}
            aiAnalysis={aiAnalysis}
          />
          <Link
            href="/intelligence"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-full bg-white text-[#161817] border border-black/8 hover:bg-[#F7F7F4] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#4D6656]" />
            AI Workspace
          </Link>
          <Link
            href="/reports"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-full bg-white text-[#161817] border border-black/8 hover:bg-[#F7F7F4] transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-[#4D6656]" />
            Share Report
          </Link>
        </div>
      </section>

      {/* 4 Minimal Bento KPI Cards (Reference #1 & #2 tinted + dark-sage hero card) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="sentinel-panel p-5 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#686D66]">
              <span>Planetary Kp</span>
              <GlossaryTooltip id="kp" />
            </div>
            <div className="text-3xl font-semibold text-[#161817] mt-1 tabular-nums">
              {current.kp ? current.kp.kp.toFixed(2) : "N/A"}
            </div>
            <div className="text-[11px] font-mono text-[#4D6656] mt-1.5">
              {current.kp ? `${current.kp.noaaScale} · ${current.kp.classification}` : "Unavailable"}
            </div>
          </div>
          {/* Mini bar sparkline */}
          <div className="flex items-end gap-1 h-12 shrink-0">
            {series.kpObserved.slice(-7).map((k, i) => (
              <div
                key={i}
                className="w-1.5 rounded-full bg-[#4D6656]/75"
                style={{ height: `${Math.max(18, Math.min(100, (k.kp / 9) * 100))}%` }}
              />
            ))}
          </div>
        </div>

        <div className="sentinel-mint-card p-5 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#4D6656]">
              <span>Solar Wind Speed</span>
              <GlossaryTooltip id="wind" />
            </div>
            <div className="text-3xl font-semibold text-[#161817] mt-1 tabular-nums">
              {current.solarWind?.speedKmS != null ? `${current.solarWind.speedKmS.toFixed(0)}` : "N/A"}
              <span className="text-sm font-normal text-[#686D66] ml-1">km/s</span>
            </div>
            <div className="text-[11px] font-mono text-[#4D6656] mt-1.5">
              Density: {current.solarWind?.densityPerCm3 != null ? `${current.solarWind.densityPerCm3.toFixed(2)} p/cm³` : "N/A"}
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/80 text-[10px] font-mono text-[#4D6656]">
            {current.solarWind?.source ?? "RTSW"}
          </span>
        </div>

        <div className="sentinel-sandstone-card p-5 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#8C6223]">
              <span>IMF Bt / Bz</span>
              <GlossaryTooltip id="bz" />
            </div>
            <div className="text-3xl font-semibold text-[#161817] mt-1 tabular-nums">
              {current.magField?.bz != null ? `${current.magField.bz.toFixed(1)}` : "N/A"}
              <span className="text-sm font-normal text-[#686D66] ml-1">nT</span>
            </div>
            <div className="text-[11px] font-mono text-[#8C6223] mt-1.5">
              Total Bt: {current.magField?.bt != null ? `${current.magField.bt.toFixed(1)} nT` : "N/A"}{" "}
              {current.magField?.bz != null && current.magField.bz < -5 ? "(South)" : "(North)"}
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/80 text-[10px] font-mono text-[#8C6223]">
            L1 IMF
          </span>
        </div>

        {/* Signature Sage-Olive Dark Card (Reference #2 "Activity" card) */}
        <div className="sentinel-sage-hero p-5 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-white/75">
              <span>GOES X-Ray & Alerts</span>
              <GlossaryTooltip id="xray" dark />
            </div>
            <div className="text-3xl font-semibold text-white mt-1 tabular-nums">
              {current.xrayFlux?.flareClass ?? "N/A"}
            </div>
            <Link
              href="/alerts"
              className="inline-flex items-center gap-1 text-[11px] font-mono text-[#F4F0E6] hover:underline mt-1.5"
            >
              {events.alerts.length} NOAA Alerts →
            </Link>
          </div>
          <svg viewBox="0 0 60 28" className="w-16 h-8 text-white/85 shrink-0">
            <path
              d="M2 22 C 12 22, 16 10, 26 14 C 36 18, 42 6, 58 8"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </section>

      {/* 3D Sun-to-Earth Dark Card + L1/Scales Strip | AI Intelligence White Card */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-7 flex flex-col gap-4">
          <SpaceSceneWrapper
            mode="sun-to-earth"
            kp={current.kp?.kp}
            solarWindSpeed={current.solarWind?.speedKmS}
            bz={current.magField?.bz}
            flareClass={current.xrayFlux?.flareClass}
            aurora={snapshot.aurora}
            compact
          />

          {/* Compact L1 & Official Scales Strip (eliminates vertical gap cleanly) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 flex-1">
            <div className="sentinel-panel p-4 flex flex-col justify-between">
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#4D6656]">
                NOAA R / S / G Scales
              </div>
              <div className="flex items-center gap-3 mt-2 font-mono text-lg font-semibold text-[#161817]">
                <span>R{current.noaaScales?.r.scale ?? "0"}</span>
                <span className="text-black/15">·</span>
                <span>S{current.noaaScales?.s.scale ?? "0"}</span>
                <span className="text-black/15">·</span>
                <span>G{current.noaaScales?.g.scale ?? "0"}</span>
              </div>
              <div className="text-[11px] text-[#686D66] mt-1">
                {current.noaaScales?.g.text ?? "Quiet"} geomagnetic outlook
              </div>
            </div>

            <Link
              href="/isro"
              className="sentinel-panel p-4 flex flex-col justify-between hover:border-[#4D6656]/35 transition-colors"
            >
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#4D6656]">
                L1 Lead Time (Aditya-L1)
              </div>
              <div className="text-lg font-mono font-semibold text-[#161817] mt-2">
                {current.solarWind?.speedKmS
                  ? `~${Math.round(1_500_000 / current.solarWind.speedKmS / 60)} min`
                  : "N/A"}
              </div>
              <div className="text-[11px] text-[#4D6656] mt-1">
                1.5M km sunward warning →
              </div>
            </Link>

            <Link
              href="/impacts/radio"
              className="sentinel-panel p-4 flex flex-col justify-between hover:border-[#4D6656]/35 transition-colors"
            >
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#4D6656]">
                D-RAP HF Absorption
              </div>
              <div className="text-lg font-mono font-semibold text-[#161817] mt-2">
                {current.drap?.maxFrequencyMHz != null
                  ? `${current.drap.maxFrequencyMHz.toFixed(1)} MHz`
                  : "N/A"}
              </div>
              <div className="text-[11px] text-[#686D66] mt-1 truncate">
                {current.drap?.regionSummary ?? "Normal D-region"}
              </div>
            </Link>
          </div>
        </div>
        <div className="xl:col-span-5">
          <AiAnalysisPanel
            analysis={aiAnalysis}
            loading={aiLoading}
            error={aiError}
            onTrigger={runAnalysis}
            triggerLabel="Refresh Translator"
          />
        </div>
      </section>

      {/* Six-Domain Earth Impact Bento Matrix */}
      <section className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="Deterministic Scientific Impact Engine"
          title="Earth Infrastructure & Technology Matrix"
          source="Rule-based evaluation over NOAA SWPC & GOES feeds"
          timestamp={snapshot.generatedAt}
          rightSlot={
            <Link
              href="/impacts"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4D6656] hover:underline"
            >
              Full Matrix <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {impacts.map((imp) => (
            <Link
              key={imp.domain}
              href={`/impacts/${imp.domain}`}
              className="sentinel-elevated p-4 hover:border-[#4D6656]/35 hover:bg-white transition-all flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#161817]">
                    <Radio className="w-4 h-4 text-[#4D6656]" />
                    {imp.title}
                  </div>
                  <SeverityBadge level={imp.level} />
                </div>
                <div className="text-xs font-mono text-[#4D6656] mb-1">{imp.statusLabel}</div>
                <p className="text-xs text-[#686D66] line-clamp-2 leading-relaxed">
                  {imp.summary}
                </p>
              </div>
              <div className="pt-2 border-t border-black/5 flex items-center justify-between text-[11px] font-mono text-[#686D66]">
                <span>Confidence: {imp.confidence}</span>
                <span className="text-[#4D6656]">{imp.evidence.length} citations →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Clean Telemetry Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <KpObservedChart data={series.kpObserved} />
        <SolarWindChart data={series.solarWind} />
        <MagFieldChart data={series.magField} />
        <XrayFluxChart data={series.xrayFlux} />
      </section>

      {/* Active Official Alerts & Recent Solar Events */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="sentinel-panel p-5">
          <PanelHeader
            eyebrow="Official Advisories"
            title="Latest NOAA SWPC Alerts"
            source="NOAA SWPC alerts.json"
            timestamp={events.alerts[0]?.issueDatetime}
            rightSlot={
              <Link href="/alerts" className="text-xs font-medium text-[#4D6656] hover:underline">
                View All →
              </Link>
            }
          />
          <div className="space-y-2.5">
            {events.alerts.slice(0, 5).map((alert) => (
              <Link
                key={alert.id}
                href={`/alerts/${encodeURIComponent(alert.id)}`}
                className="block p-3.5 rounded-xl bg-[#F7F7F4] border border-black/5 hover:border-[#4D6656]/30 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-mono text-[#4D6656]">
                    {alert.code} · {alert.category}
                  </span>
                  <SeverityBadge level={alert.severity} />
                </div>
                <div className="text-sm text-[#161817] font-medium">{alert.title}</div>
                <div className="text-[11px] font-mono text-[#686D66] mt-1">
                  Issued UTC: {alert.issueDatetime.slice(0, 19)}Z
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="sentinel-panel p-5">
          <PanelHeader
            eyebrow="Solar Activity Feed"
            title="Recent Flares (GOES) & CMEs (NASA DONKI)"
            source="GOES XRS & NASA DONKI"
            timestamp={events.flares[0]?.maxTime ?? events.cmes[0]?.startTime}
            rightSlot={
              <Link href="/solar/events" className="text-xs font-medium text-[#4D6656] hover:underline">
                Explorer →
              </Link>
            }
          />
          <div className="space-y-2.5">
            {events.flares.slice(0, 4).map((f) => (
              <Link
                key={f.id}
                href={`/solar/events/${encodeURIComponent(f.id)}`}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F7F7F4] border border-black/5 hover:border-[#4D6656]/30 transition-colors"
              >
                <div>
                  <div className="text-xs font-mono text-[#9E5C1E] font-medium">
                    SOLAR FLARE · {f.maxClass}
                  </div>
                  <div className="text-xs text-[#686D66] font-mono mt-0.5">
                    Max UTC: {f.maxTime.slice(0, 19)}Z · {f.source}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#4D6656]" />
              </Link>
            ))}
            {events.cmes.slice(0, 3).map((c) => (
              <Link
                key={c.id}
                href={`/solar/events/${encodeURIComponent(c.id)}`}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F7F7F4] border border-black/5 hover:border-[#4D6656]/30 transition-colors"
              >
                <div>
                  <div className="text-xs font-mono text-[#4D6656] font-medium">
                    DONKI CME · {c.speedKmS ? `${c.speedKmS} km/s` : "Observed"} ·{" "}
                    {c.sourceLocation || "Solar Disk"}
                  </div>
                  <div className="text-xs text-[#686D66] font-mono mt-0.5">
                    Start UTC: {c.startTime.slice(0, 19)}Z
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-[#4D6656]" />
              </Link>
            ))}
            {events.cmes.length === 0 && (
              <div className="p-3 rounded-xl bg-[#F7F7F4] border border-black/5 text-xs font-mono text-[#686D66] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#9E5C1E]" />
                NASA DONKI CME feed currently unavailable or no CMEs in window.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
