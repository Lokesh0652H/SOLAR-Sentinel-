"use client";

import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AiAnalysisPanel } from "@/components/intelligence/AiAnalysisPanel";
import { ErrorPanel, LoadingPanel, PanelHeader } from "@/components/shared/UiPrimitives";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";
import type { AIAnalysisOutput } from "@/types/space-weather";

export default function SolarEventDetailPage() {
  const params = useParams<{ id: string }>();
  const eventId = decodeURIComponent(params.id);
  const { snapshot, loading, error, refresh } = useSpaceWeatherSnapshot();
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisOutput | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  if (loading) return <LoadingPanel label="Loading event telemetry record..." />;
  if (error || !snapshot) return <ErrorPanel message={error ?? "Failed to load"} onRetry={refresh} />;

  const flare = snapshot.events.flares.find((f) => f.id === eventId);
  const cme = snapshot.events.cmes.find((c) => c.id === eventId);

  if (!flare && !cme) {
    return (
      <div className="space-y-4">
        <Link href="/solar/events" className="inline-flex items-center gap-1.5 text-xs font-mono text-[#4D6656]">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Event Explorer
        </Link>
        <ErrorPanel
          title="Event Not Found in Active Window"
          message={`Event ID '${eventId}' is outside the current 7–14 day live feed window.`}
        />
      </div>
    );
  }

  const explainEvent = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          focus: "event",
          eventId,
          eventType: flare ? "flare" : "cme",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Explanation failed");
      setAiAnalysis(json.analysis);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to explain event");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link href="/solar/events" className="inline-flex items-center gap-1.5 text-xs font-mono text-[#4D6656] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Solar Event Explorer
      </Link>

      {flare && (
        <div className="sentinel-panel p-5">
          <PanelHeader
            eyebrow="GOES Solar Flare Record"
            title={`Class ${flare.maxClass} X-Ray Flare`}
            source={flare.source}
            timestamp={flare.maxTime}
            rightSlot={
              <a href={flare.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-mono text-[#4D6656] hover:underline">
                Official GOES Feed <ExternalLink className="w-3.5 h-3.5" />
              </a>
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
            <div className="sentinel-elevated p-3">
              <div className="text-[#4D6656]">BEGIN TIME (UTC)</div>
              <div className="text-[#161817] mt-1">{flare.beginTime}</div>
            </div>
            <div className="sentinel-elevated p-3">
              <div className="text-[#4D6656]">PEAK TIME (UTC)</div>
              <div className="text-[#9E5C1E] mt-1">{flare.maxTime}</div>
            </div>
            <div className="sentinel-elevated p-3">
              <div className="text-[#4D6656]">END TIME (UTC)</div>
              <div className="text-[#161817] mt-1">{flare.endTime ?? "Ongoing / N/A"}</div>
            </div>
            <div className="sentinel-elevated p-3">
              <div className="text-[#4D6656]">PEAK FLUX (0.1–0.8 nm)</div>
              <div className="text-[#161817] mt-1">
                {flare.maxXrlong != null ? `${flare.maxXrlong.toExponential(2)} W/m²` : "N/A"}
              </div>
            </div>
          </div>
        </div>
      )}

      {cme && (
        <div className="sentinel-panel p-5 space-y-4">
          <PanelHeader
            eyebrow="NASA DONKI Coronal Mass Ejection"
            title={cme.id}
            source="NASA CCMC DONKI"
            timestamp={cme.startTime}
            rightSlot={
              <a href={cme.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-mono text-[#4D6656] hover:underline">
                Official DONKI Record <ExternalLink className="w-3.5 h-3.5" />
              </a>
            }
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
            <div className="sentinel-elevated p-3">
              <div className="text-[#4D6656]">MEASURED SPEED</div>
              <div className="text-[#161817] mt-1">{cme.speedKmS != null ? `${cme.speedKmS} km/s` : "N/A"}</div>
            </div>
            <div className="sentinel-elevated p-3">
              <div className="text-[#4D6656]">HALF-ANGLE WIDTH</div>
              <div className="text-[#161817] mt-1">{cme.halfAngleDeg != null ? `${cme.halfAngleDeg}°` : "N/A"}</div>
            </div>
            <div className="sentinel-elevated p-3">
              <div className="text-[#4D6656]">SOLAR SOURCE</div>
              <div className="text-[#161817] mt-1">{cme.sourceLocation || "Undetermined"}</div>
            </div>
            <div className="sentinel-elevated p-3">
              <div className="text-[#4D6656]">INSTRUMENTS</div>
              <div className="text-[#161817] mt-1">{cme.instruments.join(", ") || "N/A"}</div>
            </div>
          </div>
          <p className="text-sm text-[#686D66] leading-relaxed">{cme.note}</p>

          {cme.enlilPredictions.length > 0 && (
            <div className="sentinel-sandstone-card p-4">
              <div className="text-[11px] font-mono uppercase text-[#4D6656] mb-2">
                Associated WSA-Enlil Model Runs (Forecast Only — With Uncertainty)
              </div>
              {cme.enlilPredictions.map((pred, i) => (
                <div key={i} className="text-xs font-mono text-[#161817] flex flex-wrap gap-4 py-1">
                  <span>Shock Arrival Est: {pred.estimatedShockArrivalTime ?? "No Earth impact modeled"}</span>
                  <span>Glancing Blow: {pred.isEarthGB ? "Yes" : "No"}</span>
                  <span>Kp Est (90/135/180°): {[pred.kp90, pred.kp135, pred.kp180].filter((x) => x !== null).join("/") || "N/A"}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <AiAnalysisPanel
        analysis={aiAnalysis}
        loading={aiLoading}
        error={aiError}
        onTrigger={explainEvent}
        triggerLabel="Explain Event with AI"
      />
    </div>
  );
}
