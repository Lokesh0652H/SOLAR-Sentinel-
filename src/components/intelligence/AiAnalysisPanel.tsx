"use client";

import { ChevronDown, ChevronUp, ExternalLink, Sparkles } from "lucide-react";
import { useState } from "react";
import { PanelHeader } from "@/components/shared/UiPrimitives";
import type { AIAnalysisOutput } from "@/types/space-weather";

export function AiAnalysisPanel({
  analysis,
  loading,
  error,
  onTrigger,
  triggerLabel = "Generate Evidence-Grounded Analysis",
}: {
  analysis: AIAnalysisOutput | null;
  loading: boolean;
  error: string | null;
  onTrigger: () => void;
  triggerLabel?: string;
}) {
  const [showEvidence, setShowEvidence] = useState(false);

  return (
    <div className="sentinel-panel p-5 h-full flex flex-col">
      <PanelHeader
        eyebrow="Evidence-Grounded Intelligence"
        title="AI Impact Translator"
        source={analysis ? analysis.modelUsed : "NOAA + Rules Engine + Gemini"}
        timestamp={analysis?.groundedOnSnapshotAt}
        rightSlot={
          <button
            onClick={onTrigger}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full bg-[#4D6656] text-white hover:bg-[#3d5245] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {loading ? "Synthesizing..." : triggerLabel}
          </button>
        }
      />

      {error && (
        <div className="p-3 mb-4 rounded-xl bg-[#FADCD9] border border-[#B84339]/25 text-xs text-[#9E2F26]">
          {error}
        </div>
      )}

      {!analysis && !loading && (
        <p className="text-xs text-[#686D66] leading-relaxed">
          Run the intelligence translator to combine deterministic Scientific Rules Engine assessments with structured evidence citations.
        </p>
      )}

      {loading && (
        <div className="py-8 text-xs font-mono text-[#4D6656] animate-pulse">
          Compiling live NOAA observations, deterministic thresholds, and structured JSON output...
        </div>
      )}

      {analysis && !loading && (
        <div className="space-y-4">
          {analysis.notice && (
            <div className="p-3 rounded-xl bg-[#F8F0DC] border border-[#8C6223]/20 text-[11px] font-mono text-[#8C6223]">
              {analysis.notice}
            </div>
          )}

          <div className="sentinel-sandstone-card p-4">
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#8C6223] mb-1">
              Executive Synthesis · Confidence: {analysis.confidence}
            </div>
            <p className="text-sm text-[#161817] leading-relaxed">{analysis.summary}</p>
          </div>

          {analysis.conditions.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {analysis.conditions.slice(0, 4).map((c, idx) => (
                <div key={idx} className="sentinel-elevated p-3">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#4D6656]">
                    <span className="truncate">{c.metric}</span>
                    <span>{c.timestamp.slice(11, 19)}Z</span>
                  </div>
                  <div className="text-sm font-semibold text-[#161817] mt-0.5">{c.reading}</div>
                  <div className="text-[11px] text-[#686D66] mt-0.5 line-clamp-2">{c.interpretation}</div>
                </div>
              ))}
            </div>
          )}

          <div className="text-xs text-[#686D66]">
            <span className="font-mono text-[#4D6656] uppercase mr-1.5">Limitations:</span>
            {analysis.limitations}
          </div>

          {analysis.recommended_monitoring.length > 0 && (
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#4D6656] mb-1.5">
                What to Monitor Next
              </div>
              <ul className="space-y-1 text-xs text-[#161817]">
                {analysis.recommended_monitoring.slice(0, 3).map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#4D6656]">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Feature 36: Evidence & Source Explorer */}
          <div className="pt-2 border-t border-black/6">
            <button
              onClick={() => setShowEvidence((v) => !v)}
              className="inline-flex items-center gap-2 text-xs font-mono text-[#4D6656] hover:text-[#161817] cursor-pointer"
            >
              {showEvidence ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              Evidence & Source Explorer ({analysis.evidence.length} citations)
            </button>

            {showEvidence && (
              <div className="mt-3 space-y-2">
                {analysis.evidence.map((ev, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-xl bg-[#F7F7F4] border border-black/5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono"
                  >
                    <div>
                      <div className="text-[#161817]">{ev.observation}</div>
                      <div className="text-[#686D66] mt-0.5">
                        {ev.source} · {ev.timestamp}
                      </div>
                    </div>
                    <a
                      href={ev.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#4D6656] hover:underline"
                    >
                      Source <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
