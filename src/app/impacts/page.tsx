"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ErrorPanel, LoadingPanel, PanelHeader, SeverityBadge } from "@/components/shared/UiPrimitives";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";
import type { ImpactDomainId } from "@/types/space-weather";

const PERSONAS: Array<{
  id: string;
  label: string;
  domain: ImpactDomainId;
  headlinePrefix: string;
}> = [
  { id: "gps", label: "Drone / GPS User", domain: "gps", headlinePrefix: "Navigation & Drone Positioning" },
  { id: "traveler", label: "Airline Passenger", domain: "aviation", headlinePrefix: "Flight & Polar Route Context" },
  { id: "aurora", label: "Aurora Chaser", domain: "aurora", headlinePrefix: "Night-Sky Viewing Outlook" },
  { id: "radio", label: "Amateur Radio", domain: "radio", headlinePrefix: "Shortwave (HF) Propagation" },
  { id: "student", label: "Student / Curious", domain: "satellites", headlinePrefix: "Orbital & Space Environment" },
];

export default function ImpactsOverviewPage() {
  const { snapshot, loading, error, refresh } = useSpaceWeatherSnapshot();
  const [personaId, setPersonaId] = useState(PERSONAS[0].id);

  if (loading) return <LoadingPanel label="Evaluating six-domain scientific impact rules..." />;
  if (error || !snapshot) return <ErrorPanel message={error ?? "Unavailable"} onRetry={refresh} />;

  const activePersona = PERSONAS.find((p) => p.id === personaId) ?? PERSONAS[0];
  const personaAssessment = snapshot.impacts.find((i) => i.domain === activePersona.domain);

  return (
    <div className="space-y-6">
      <div className="sentinel-panel p-5 space-y-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
            Module F · Everyday & Infrastructure Intelligence
          </div>
          <h1 className="text-2xl font-semibold text-[#161817] mt-1">
            Earth Impact Matrix & Everyday Translator
          </h1>
          <p className="text-xs text-[#686D66] mt-1">
            All assessments distinguish potential technological sensitivity from confirmed infrastructure outages and never treat missing telemetry as zero risk.
          </p>
        </div>

        {/* Everyday User Persona Switcher */}
        <div className="sentinel-sandstone-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#8C6223]">
              How Does This Affect Me Today?
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PERSONAS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPersonaId(p.id)}
                  className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                    personaId === p.id
                      ? "bg-[#141614] text-white"
                      : "bg-white/80 text-[#161817] hover:bg-white"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {personaAssessment && (
            <div className="flex flex-wrap items-start justify-between gap-3 pt-1">
              <div className="space-y-1 max-w-3xl">
                <div className="text-sm font-semibold text-[#161817]">
                  {activePersona.headlinePrefix}: {personaAssessment.statusLabel}
                </div>
                <p className="text-xs text-[#161817]/85 leading-relaxed">
                  {personaAssessment.summary}
                </p>
              </div>
              <SeverityBadge level={personaAssessment.level} />
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {snapshot.impacts.map((imp) => (
          <div key={imp.domain} className="sentinel-panel p-5 flex flex-col justify-between gap-4">
            <div>
              <PanelHeader
                eyebrow={`Domain: ${imp.domain.toUpperCase()}`}
                title={imp.title}
                source={`Confidence: ${imp.confidence}`}
                timestamp={snapshot.generatedAt}
                rightSlot={<SeverityBadge level={imp.level} />}
              />
              <div className="text-xs font-mono text-[#4D6656] mb-2">{imp.statusLabel}</div>
              <p className="text-sm text-[#161817] leading-relaxed mb-3">{imp.summary}</p>
              <div className="text-xs text-[#686D66] bg-[#F7F7F4] p-3 rounded border border-black/8">
                <strong className="text-[#4D6656] font-mono">Limitations:</strong> {imp.limitations}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-black/8 text-xs font-mono">
              <span className="text-[#4D6656]">Monitor: {imp.whatToMonitor}</span>
              <Link
                href={`/impacts/${imp.domain}`}
                className="inline-flex items-center gap-1 text-[#4D6656] hover:underline shrink-0 ml-3"
              >
                Open Domain <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
