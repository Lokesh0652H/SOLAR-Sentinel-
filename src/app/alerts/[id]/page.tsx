"use client";

import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { AiAnalysisPanel } from "@/components/intelligence/AiAnalysisPanel";
import { ErrorPanel, LoadingPanel, PanelHeader, SeverityBadge } from "@/components/shared/UiPrimitives";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";
import type { AIAnalysisOutput } from "@/types/space-weather";

export default function AlertDetailPage() {
  const params = useParams<{ id: string }>();
  const alertId = decodeURIComponent(params.id);
  const { snapshot, loading, error, refresh } = useSpaceWeatherSnapshot();
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisOutput | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  if (loading) return <LoadingPanel label="Loading official NOAA alert record..." />;
  if (error || !snapshot) return <ErrorPanel message={error ?? "Unavailable"} onRetry={refresh} />;

  const alert = snapshot.events.alerts.find((a) => a.id === alertId);
  if (!alert) {
    return (
      <div className="space-y-4">
        <Link href="/alerts" className="inline-flex items-center gap-1.5 text-xs font-mono text-[#4D6656]">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Alert Center
        </Link>
        <ErrorPanel title="Alert Not Found" message={`Alert '${alertId}' was not found in active history.`} />
      </div>
    );
  }

  const explainAlert = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ focus: "event", eventId: alertId, eventType: "alert" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      setAiAnalysis(json.analysis);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to translate alert");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link href="/alerts" className="inline-flex items-center gap-1.5 text-xs font-mono text-[#4D6656] hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Official Alert Center
      </Link>

      <div className="sentinel-panel p-5 space-y-4">
        <PanelHeader
          eyebrow={`NOAA SWPC Product ${alert.productId} · ${alert.category}`}
          title={alert.title}
          source="NOAA Space Weather Prediction Center"
          timestamp={alert.issueDatetime}
          rightSlot={
            <div className="flex items-center gap-3">
              <SeverityBadge level={alert.severity} />
              <a
                href={alert.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-mono text-[#4D6656] hover:underline"
              >
                Raw JSON <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          }
        />

        <pre className="p-4 rounded bg-[#F7F7F4] border border-black/8 text-xs font-mono text-[#161817] whitespace-pre-wrap leading-relaxed overflow-x-auto">
          {alert.message}
        </pre>
      </div>

      <AiAnalysisPanel
        analysis={aiAnalysis}
        loading={aiLoading}
        error={aiError}
        onTrigger={explainAlert}
        triggerLabel="Translate Alert in Plain Language"
      />
    </div>
  );
}
