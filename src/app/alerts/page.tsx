"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ALERTS_HUB_TABS, HubTabs } from "@/components/shared/HubTabs";
import {
  EmptyPanel,
  ErrorPanel,
  LoadingPanel,
  PanelHeader,
  SeverityBadge,
} from "@/components/shared/UiPrimitives";
import { useSpaceWeatherSnapshot, useUserPreferences } from "@/hooks/useSpaceWeather";
import type { OfficialAlert } from "@/types/space-weather";

const CATEGORIES: Array<OfficialAlert["category"] | "All"> = [
  "All",
  "Geomagnetic",
  "Solar Radiation",
  "Radio Blackout",
  "Electron Flux",
  "Solar Flare",
  "Summary",
  "Other",
];

export default function AlertsPage() {
  const { snapshot, loading, error, refresh } = useSpaceWeatherSnapshot();
  const { prefs } = useUserPreferences();
  const [category, setCategory] = useState<OfficialAlert["category"] | "All">("All");
  const [onlyMyPrefs, setOnlyMyPrefs] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.events.alerts.filter((a) => {
      if (category !== "All" && a.category !== category) return false;
      if (onlyMyPrefs && !prefs.enabledCategories.includes(a.category)) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        if (
          !a.title.toLowerCase().includes(q) &&
          !a.code.toLowerCase().includes(q) &&
          !a.message.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [snapshot, category, onlyMyPrefs, prefs.enabledCategories, query]);

  if (loading) return <LoadingPanel label="Loading official NOAA SWPC alert archive..." />;
  if (error || !snapshot) return <ErrorPanel message={error ?? "Alerts unavailable"} onRetry={refresh} />;

  return (
    <div className="space-y-6">
      <HubTabs tabs={ALERTS_HUB_TABS} />
      <div className="sentinel-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
            Module E · Early Warnings & Deduplicated Alert History
          </div>
          <h1 className="text-2xl font-semibold text-[#161817] mt-1">
            Official NOAA SWPC Alert Center ({filtered.length} Records)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by code, text..."
            className="px-3 py-1.5 rounded bg-[#F7F7F4] border border-black/10 text-xs text-[#161817] focus:outline-none focus:border-[#C5AD8B]"
          />
          <button
            onClick={() => setOnlyMyPrefs((v) => !v)}
            className={`px-3 py-1.5 rounded text-xs font-mono cursor-pointer border ${
              onlyMyPrefs
                ? "bg-[#4D6656] text-white border-[#4D6656]/50"
                : "bg-[#F7F7F4] text-[#686D66] border-black/10"
            }`}
          >
            {onlyMyPrefs ? "Showing Preference Matches" : "Apply My Preferences"}
          </button>
          <Link
            href="/settings"
            className="px-3 py-1.5 rounded text-xs font-mono bg-[#EFEFE9] text-[#4D6656] border border-[rgba(197,173,139,0.3)]"
          >
            Thresholds & Notifications
          </Link>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3 py-1 rounded text-xs font-mono cursor-pointer ${
              category === cat
                ? "bg-[#4D6656] text-white border border-[#4D6656]/50"
                : "bg-white text-[#686D66] border border-black/8"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="Official NOAA Messages"
          title="Chronological Alerts, Watches & Warnings"
          source="https://services.swpc.noaa.gov/products/alerts.json"
          timestamp={snapshot.events.alerts[0]?.issueDatetime}
        />
        {filtered.length === 0 ? (
          <EmptyPanel message="No alerts match your current filter criteria." />
        ) : (
          <div className="space-y-3">
            {filtered.map((a) => (
              <Link
                key={a.id}
                href={`/alerts/${encodeURIComponent(a.id)}`}
                className="block p-4 rounded bg-[#F7F7F4] border border-black/8 hover:border-[#4D6656]/45 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 text-xs font-mono text-[#4D6656]">
                    <span>{a.code}</span>
                    <span>·</span>
                    <span>{a.category}</span>
                    <span>·</span>
                    <span className="text-[#686D66]">{a.issueDatetime.slice(0, 19)}Z</span>
                  </div>
                  <SeverityBadge level={a.severity} />
                </div>
                <div className="text-sm font-medium text-[#161817]">{a.title}</div>
                <p className="text-xs font-mono text-[#686D66] mt-1.5 line-clamp-2 whitespace-pre-line">
                  {a.message}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
