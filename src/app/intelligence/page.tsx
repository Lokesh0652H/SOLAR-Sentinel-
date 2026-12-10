"use client";

import { MessageSquare, Sparkles, Sun } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AiAnalysisPanel } from "@/components/intelligence/AiAnalysisPanel";
import { AI_HUB_TABS, HubTabs } from "@/components/shared/HubTabs";
import { PdfExportButton } from "@/components/shared/PdfExportButton";
import { ErrorPanel, LoadingPanel, PanelHeader, SeverityBadge } from "@/components/shared/UiPrimitives";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";
import type { AIAnalysisOutput } from "@/types/space-weather";

export default function IntelligenceWorkspacePage() {
  const { snapshot, loading, error, refresh } = useSpaceWeatherSnapshot();
  const [analysis, setAnalysis] = useState<AIAnalysisOutput | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [horizon, setHorizon] = useState<"morning" | "evening" | "shift-handover">("morning");

  if (loading) return <LoadingPanel label="Loading live telemetry for AI workspace..." />;
  if (error || !snapshot) return <ErrorPanel message={error ?? "Unavailable"} onRetry={refresh} />;

  const triggerTranslate = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ focus: "overview" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      setAnalysis(json.analysis);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed");
    } finally {
      setAiLoading(false);
    }
  };

  const triggerBriefing = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/briefing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ horizon }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      setAnalysis(json.briefing);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <HubTabs tabs={AI_HUB_TABS} />
      <div className="sentinel-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
            Module D · Evidence-Grounded AI Pipeline
          </div>
          <h1 className="text-2xl font-semibold text-[#161817] mt-1">
            AI Impact Translator, Daily Briefing & Risk Assessment
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={horizon}
            onChange={(e) => setHorizon(e.target.value as typeof horizon)}
            className="px-3 py-1.5 rounded bg-[#F7F7F4] border border-black/10 text-xs font-mono text-[#161817]"
          >
            <option value="morning">Morning Briefing</option>
            <option value="evening">Evening Briefing</option>
            <option value="shift-handover">Shift Handover</option>
          </select>
          <button
            onClick={triggerBriefing}
            disabled={aiLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#C5AD8B]/15 text-[#161817] border border-[#4D6656]/40 text-xs font-mono cursor-pointer hover:bg-[#C5AD8B]/25"
          >
            <Sun className="w-3.5 h-3.5 text-[#4D6656]" />
            Generate Daily Briefing
          </button>
          <PdfExportButton
            title="AI Space Weather Intelligence Briefing"
            snapshot={snapshot}
            aiAnalysis={analysis}
          />
          <Link
            href="/copilot"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#4D6656] text-white border border-[rgba(145,161,135,0.3)] text-xs font-mono"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#4D6656]" />
            Open Copilot
          </Link>
        </div>
      </div>

      {/* Pipeline Explanation Strip */}
      <div className="sentinel-panel p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <div className="sentinel-elevated p-3">
          <div className="font-mono text-[#4D6656] uppercase text-[10px]">Step 1 · Official Feeds</div>
          <div className="text-[#161817] mt-1">NOAA SWPC + GOES + NASA DONKI normalized with UTC timestamps</div>
        </div>
        <div className="sentinel-elevated p-3">
          <div className="font-mono text-[#4D6656] uppercase text-[10px]">Step 2 · Rules Engine</div>
          <div className="text-[#161817] mt-1">Deterministic thresholds assess all 6 impact domains independently</div>
        </div>
        <div className="sentinel-elevated p-3">
          <div className="font-mono text-[#4D6656] uppercase text-[10px]">Step 3 · Gemini Synthesis</div>
          <div className="text-[#161817] mt-1">Zod-validated JSON narrative grounded strictly in retrieved evidence</div>
        </div>
        <div className="sentinel-elevated p-3">
          <div className="font-mono text-[#4D6656] uppercase text-[10px]">Step 4 · Provenance</div>
          <div className="text-[#161817] mt-1">Transparent source URLs, confidence & limitations attached</div>
        </div>
      </div>

      <AiAnalysisPanel
        analysis={analysis}
        loading={aiLoading}
        error={aiError}
        onTrigger={triggerTranslate}
        triggerLabel="Run Full Impact Translator"
      />

      {/* Deterministic Rules Engine Assessment Table */}
      <div className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="Deterministic Baseline (Non-LLM)"
          title="Scientific Rules Engine Domain Scores & Evidence"
          source="Solar Sentinel Rules Engine"
          timestamp={snapshot.generatedAt}
          rightSlot={<Sparkles className="w-4 h-4 text-[#4D6656]" />}
        />
        <div className="space-y-3">
          {snapshot.impacts.map((imp) => (
            <div key={imp.domain} className="sentinel-elevated p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="text-sm font-medium text-[#161817]">{imp.title}</div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-[#686D66]">
                    Confidence: {imp.confidence}
                  </span>
                  <SeverityBadge level={imp.level} />
                </div>
              </div>
              <p className="text-xs text-[#686D66] leading-relaxed">{imp.summary}</p>
              <div className="text-[11px] font-mono text-[#4D6656] mt-2">
                Limitation: {imp.limitations}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
