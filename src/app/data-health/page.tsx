"use client";

import { ExternalLink, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { HubTabs, PLATFORM_HUB_TABS } from "@/components/shared/HubTabs";
import { ErrorPanel, LoadingPanel, PanelHeader, SeverityBadge } from "@/components/shared/UiPrimitives";
import type { SeverityLevel } from "@/config/theme";
import type { DataSourceHealth } from "@/types/space-weather";

function statusToSeverity(status: DataSourceHealth["status"]): SeverityLevel {
  if (status === "ok") return "quiet";
  if (status === "degraded") return "moderate";
  return "critical";
}

export default function DataHealthPage() {
  const [sources, setSources] = useState<DataSourceHealth[]>([]);
  const [generatedAt, setGeneratedAt] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHealth = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/data-health", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setSources(json.sources ?? []);
      setGeneratedAt(json.generatedAt ?? "");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to inspect endpoint health");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = setTimeout(() => {
      void loadHealth();
    }, 0);
    return () => clearTimeout(id);
  }, []);

  if (loading) return <LoadingPanel label="Probing NOAA SWPC, NASA DONKI & Gemini status..." />;
  if (error) return <ErrorPanel message={error} onRetry={loadHealth} />;

  const okCount = sources.filter((s) => s.status === "ok").length;

  return (
    <div className="space-y-6">
      <HubTabs tabs={PLATFORM_HUB_TABS} />
      <div className="sentinel-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
            Feature 38 · Upstream Availability & Cache Telemetry
          </div>
          <h1 className="text-2xl font-semibold text-[#161817] mt-1">
            Data Health Monitor ({okCount}/{sources.length} Operational)
          </h1>
        </div>
        <button
          onClick={loadHealth}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-[#4D6656] text-white border border-[#4D6656]/40 text-xs font-mono uppercase text-[#161817] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#4D6656]" /> Re-Check All Feeds
        </button>
      </div>

      <div className="sentinel-panel p-5 overflow-x-auto">
        <PanelHeader
          eyebrow="Endpoint Verification Matrix"
          title="Live API Availability, Latency & Cache Age"
          timestamp={generatedAt}
        />
        <table className="w-full text-left border-collapse text-xs font-mono">
          <thead>
            <tr className="border-b border-black/10 text-[#4D6656]">
              <th className="py-2.5 pr-4">Feed</th>
              <th className="py-2.5 pr-4">Provider</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 pr-4">Records</th>
              <th className="py-2.5 pr-4">Cache Age</th>
              <th className="py-2.5 pr-4">Latency</th>
              <th className="py-2.5 pr-4">Source Timestamp</th>
              <th className="py-2.5">Endpoint</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[rgba(145,161,135,0.12)]">
            {sources.map((src) => (
              <tr key={src.id} className="hover:bg-[#EFEFE9]/40">
                <td className="py-3 pr-4 text-[#161817]">
                  <div>{src.name}</div>
                  {src.error && <div className="text-[10px] text-[#9E5C1E] mt-0.5">{src.error}</div>}
                </td>
                <td className="py-3 pr-4 text-[#686D66]">{src.provider}</td>
                <td className="py-3 pr-4">
                  <SeverityBadge level={statusToSeverity(src.status)} label={src.status} />
                </td>
                <td className="py-3 pr-4 text-[#161817] tabular-nums">{src.recordCount}</td>
                <td className="py-3 pr-4 text-[#686D66] tabular-nums">{src.cacheAgeSeconds}s</td>
                <td className="py-3 pr-4 text-[#686D66] tabular-nums">{src.latencyMs}ms</td>
                <td className="py-3 pr-4 text-[#686D66]">
                  {src.sourceTimestamp ? src.sourceTimestamp.slice(0, 19) + "Z" : "—"}
                </td>
                <td className="py-3">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#4D6656] hover:underline"
                  >
                    Inspect <ExternalLink className="w-3 h-3" />
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
