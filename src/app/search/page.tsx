"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import {
  EmptyPanel,
  ErrorPanel,
  LoadingPanel,
  PanelHeader,
  SeverityBadge,
} from "@/components/shared/UiPrimitives";
import type { SeverityLevel } from "@/config/theme";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";

function SearchContent() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [typeFilter, setTypeFilter] = useState<"all" | "flare" | "cme" | "alert">("all");
  const [severityFilter, setSeverityFilter] = useState<SeverityLevel | "all">("all");

  const { snapshot, loading, error, refresh } = useSpaceWeatherSnapshot();

  const results = useMemo(() => {
    if (!snapshot) return [];
    const items: Array<{
      id: string;
      type: "flare" | "cme" | "alert";
      title: string;
      details: string;
      timestamp: string;
      severity: SeverityLevel;
      href: string;
      source: string;
    }> = [
      ...snapshot.events.flares.map((f) => ({
        id: f.id,
        type: "flare" as const,
        title: `Solar Flare ${f.maxClass}`,
        details: `${f.source} · Begin ${f.beginTime}`,
        timestamp: f.maxTime,
        severity: (f.maxClass.startsWith("X")
          ? "high"
          : f.maxClass.startsWith("M")
            ? "moderate"
            : "quiet") as SeverityLevel,
        href: `/solar/events/${encodeURIComponent(f.id)}`,
        source: f.source,
      })),
      ...snapshot.events.cmes.map((c) => ({
        id: c.id,
        type: "cme" as const,
        title: `DONKI CME ${c.speedKmS ? `${c.speedKmS} km/s` : ""}`,
        details: `${c.sourceLocation} · ${c.note}`,
        timestamp: c.startTime,
        severity: ((c.speedKmS ?? 0) >= 1000
          ? "high"
          : (c.speedKmS ?? 0) >= 600
            ? "elevated"
            : "quiet") as SeverityLevel,
        href: `/solar/events/${encodeURIComponent(c.id)}`,
        source: "NASA DONKI",
      })),
      ...snapshot.events.alerts.map((a) => ({
        id: a.id,
        type: "alert" as const,
        title: `${a.code}: ${a.title}`,
        details: `${a.category} · ${a.message.slice(0, 180)}`,
        timestamp: a.issueDatetime,
        severity: a.severity,
        href: `/alerts/${encodeURIComponent(a.id)}`,
        source: "NOAA SWPC Alerts",
      })),
    ];

    const q = query.trim().toLowerCase();
    return items
      .filter((item) => {
        if (typeFilter !== "all" && item.type !== typeFilter) return false;
        if (severityFilter !== "all" && item.severity !== severityFilter) return false;
        if (q) {
          const hay = `${item.id} ${item.title} ${item.details} ${item.source}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  }, [snapshot, query, typeFilter, severityFilter]);

  if (loading) return <LoadingPanel label="Indexing flares, CMEs, and official alerts..." />;
  if (error || !snapshot) return <ErrorPanel message={error ?? "Unavailable"} onRetry={refresh} />;

  return (
    <div className="space-y-6">
      <div className="sentinel-panel p-5 space-y-4">
        <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
          Feature 39 · Global Event Discovery
        </div>
        <h1 className="text-2xl font-semibold text-[#161817]">
          Search Solar Events, CMEs & Official NOAA Alerts
        </h1>

        <div className="flex flex-wrap gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search flare class (C3, M1), CME ID, EF3A, geomagnetic..."
            className="flex-1 min-w-[240px] px-3.5 py-2 rounded bg-[#F7F7F4] border border-black/10 text-sm text-[#161817] focus:outline-none focus:border-[#C5AD8B]"
          />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
            className="px-3 py-2 rounded bg-[#F7F7F4] border border-black/10 text-xs font-mono text-[#161817]"
          >
            <option value="all">All Event Types</option>
            <option value="flare">Solar Flares</option>
            <option value="cme">NASA DONKI CMEs</option>
            <option value="alert">Official NOAA Alerts</option>
          </select>
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as typeof severityFilter)}
            className="px-3 py-2 rounded bg-[#F7F7F4] border border-black/10 text-xs font-mono text-[#161817]"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="moderate">Moderate</option>
            <option value="elevated">Elevated</option>
            <option value="quiet">Quiet</option>
          </select>
        </div>
      </div>

      <div className="sentinel-panel p-5">
        <PanelHeader eyebrow="Search Index" title={`Matching Records (${results.length})`} />
        {results.length === 0 ? (
          <EmptyPanel message="No events or alerts match your query and filters." />
        ) : (
          <div className="space-y-2.5">
            {results.slice(0, 50).map((r) => (
              <Link
                key={`${r.type}-${r.id}`}
                href={r.href}
                className="block p-3.5 rounded bg-[#F7F7F4] border border-black/8 hover:border-[#4D6656]/45 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[#4D6656]">
                    <span className="uppercase px-1.5 py-0.5 rounded bg-[#EFEFE9]">{r.type}</span>
                    <span>{r.timestamp.slice(0, 19)}Z</span>
                    <span className="text-[#686D66]">· {r.source}</span>
                  </div>
                  <SeverityBadge level={r.severity} />
                </div>
                <div className="text-sm font-medium text-[#161817]">{r.title}</div>
                <div className="text-xs text-[#686D66] mt-0.5 line-clamp-2">{r.details}</div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<LoadingPanel label="Loading search index..." />}>
      <SearchContent />
    </Suspense>
  );
}
