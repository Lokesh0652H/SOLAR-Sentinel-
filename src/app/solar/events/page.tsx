"use client";

import { ArrowRight, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { HubTabs, SOLAR_HUB_TABS } from "@/components/shared/HubTabs";
import {
  EmptyPanel,
  ErrorPanel,
  LoadingPanel,
  PanelHeader,
  SeverityBadge,
} from "@/components/shared/UiPrimitives";
import type { SeverityLevel } from "@/config/theme";
import type { CMEEvent, SolarFlareEvent } from "@/types/space-weather";

interface TimelineItem {
  id: string;
  type: "flare" | "cme" | "alert";
  timestamp: string;
  title: string;
  subtitle: string;
  severity: SeverityLevel;
  source: string;
  sourceUrl: string;
}

export default function SolarEventsPage() {
  const [data, setData] = useState<{
    flares: SolarFlareEvent[];
    cmes: CMEEvent[];
    timeline: TimelineItem[];
  } | null>(null);
  const [filter, setFilter] = useState<"all" | "flare" | "cme" | "alert">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/solar/events", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load solar events");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, []);

  if (loading) return <LoadingPanel label="Fetching GOES flares & NASA DONKI CME catalog..." />;
  if (error || !data) return <ErrorPanel message={error ?? "Unavailable"} onRetry={load} />;

  const visibleTimeline =
    filter === "all" ? data.timeline : data.timeline.filter((t) => t.type === filter);

  return (
    <div className="space-y-6">
      <HubTabs tabs={SOLAR_HUB_TABS} />
      <div className="sentinel-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
            Module B · Solar Event Intelligence
          </div>
          <h1 className="text-2xl font-semibold text-[#161817] mt-1">
            Solar Flares, NASA DONKI CMEs & Chronological Eruption Timeline
          </h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["all", "flare", "cme", "alert"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1 rounded text-xs font-mono uppercase cursor-pointer ${
                filter === tab
                  ? "bg-[#4D6656] text-white border border-[#4D6656]/50"
                  : "bg-[#F7F7F4] text-[#686D66] border border-black/8"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* CME Explorer Cards */}
      <div className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="NASA DONKI CME Catalog (14-Day Window)"
          title={`Coronal Mass Ejections (${data.cmes.length} Recorded)`}
          source="https://api.nasa.gov/DONKI/CME"
          timestamp={data.cmes[0]?.startTime}
        />
        {data.cmes.length === 0 ? (
          <EmptyPanel message="No CME records returned or NASA DONKI API rate-limited / unreachable." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {data.cmes.slice(0, 9).map((cme) => (
              <div key={cme.id} className="sentinel-elevated p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#4D6656]">
                    <span>{cme.id}</span>
                    <span>{cme.type ? `Type ${cme.type}` : "CME"}</span>
                  </div>
                  <div className="text-sm font-medium text-[#161817] mt-1">
                    Speed: {cme.speedKmS != null ? `${cme.speedKmS} km/s` : "Pending analysis"} · Half-Angle:{" "}
                    {cme.halfAngleDeg != null ? `${cme.halfAngleDeg}°` : "N/A"}
                  </div>
                  <div className="text-xs text-[#686D66] mt-1">
                    Source Region: {cme.sourceLocation || "Undetermined"} · Start: {cme.startTime.slice(0, 16)}Z
                  </div>
                  <p className="text-xs text-[#686D66] mt-2 line-clamp-3">{cme.note}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[rgba(145,161,135,0.14)] text-xs font-mono">
                  <Link
                    href={`/solar/events/${encodeURIComponent(cme.id)}`}
                    className="text-[#4D6656] hover:underline inline-flex items-center gap-1"
                  >
                    Inspect & AI Explain <ArrowRight className="w-3 h-3" />
                  </Link>
                  <a
                    href={cme.link}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#4D6656] hover:text-[#161817] inline-flex items-center gap-1"
                  >
                    DONKI <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Unified Chronological Timeline */}
      <div className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="Chronological Event Correlation"
          title={`Unified Solar Eruption & Alert Timeline (${visibleTimeline.length} Records)`}
          source="NOAA GOES XRS · NASA DONKI · NOAA Alerts"
        />
        <div className="space-y-2.5">
          {visibleTimeline.slice(0, 40).map((item) => (
            <div
              key={`${item.type}-${item.id}`}
              className="p-3.5 rounded bg-[#F7F7F4] border border-black/8 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <span className="px-1.5 py-0.5 rounded bg-[#EFEFE9] text-[#4D6656] uppercase">
                    {item.type}
                  </span>
                  <span className="text-[#686D66]">{item.timestamp.slice(0, 19)}Z</span>
                  <span className="text-[#4D6656]">· {item.source}</span>
                </div>
                <div className="text-sm font-medium text-[#161817]">{item.title}</div>
                <div className="text-xs text-[#686D66]">{item.subtitle}</div>
              </div>
              <div className="flex items-center gap-3">
                <SeverityBadge level={item.severity} />
                <Link
                  href={
                    item.type === "alert"
                      ? `/alerts/${encodeURIComponent(item.id)}`
                      : `/solar/events/${encodeURIComponent(item.id)}`
                  }
                  className="text-xs font-mono text-[#4D6656] hover:underline"
                >
                  Details →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
