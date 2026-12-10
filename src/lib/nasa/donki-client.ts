import { withServerCache } from "@/lib/caching/memory-cache";
import { normalizeUtcTimestamp } from "@/lib/scientific/thresholds";
import type { CMEEvent, DataSourceHealth, EnlilPrediction } from "@/types/space-weather";

function formatDateYmd(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export async function fetchDonkiCmes(): Promise<{
  data: CMEEvent[];
  health: DataSourceHealth;
}> {
  const started = Date.now();
  const apiKey = process.env.NASA_API_KEY?.trim() || "DEMO_KEY";
  const end = new Date();
  const start = new Date(end.getTime() - 14 * 24 * 60 * 60 * 1000);
  const url = `https://api.nasa.gov/DONKI/CME?startDate=${formatDateYmd(start)}&endDate=${formatDateYmd(end)}&api_key=${encodeURIComponent(apiKey)}`;
  const publicUrl = `https://api.nasa.gov/DONKI/CME?startDate=${formatDateYmd(start)}&endDate=${formatDateYmd(end)}`;

  try {
    const cached = await withServerCache("nasa-donki-cme", 600_000, async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 11_000);
      try {
        const res = await fetch(url, {
          signal: controller.signal,
          cache: "no-store",
          headers: { "User-Agent": "SolarSentinel/1.0" },
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} from NASA DONKI CME API`);
        }
        const raw = (await res.json()) as Array<Record<string, unknown>>;
        const events: CMEEvent[] = raw
          .map((item) => {
            const analyses = Array.isArray(item.cmeAnalyses)
              ? (item.cmeAnalyses as Array<Record<string, unknown>>)
              : [];
            const primaryAnalysis =
              analyses.find((a) => a.isMostAccurate === true) ?? analyses[0] ?? null;

            const enlilRaw = primaryAnalysis && Array.isArray(primaryAnalysis.enlilList)
              ? (primaryAnalysis.enlilList as Array<Record<string, unknown>>)
              : [];

            const enlilPredictions: EnlilPrediction[] = enlilRaw.map((e) => ({
              estimatedShockArrivalTime: e.estimatedShockArrivalTime
                ? normalizeUtcTimestamp(String(e.estimatedShockArrivalTime))
                : null,
              isEarthGB: Boolean(e.isEarthGB),
              isEarthMinorImpact: Boolean(e.isEarthMinorImpact),
              kp90: typeof e.kp_90 === "number" ? e.kp_90 : null,
              kp135: typeof e.kp_135 === "number" ? e.kp_135 : null,
              kp180: typeof e.kp_180 === "number" ? e.kp_180 : null,
              link: String(e.link ?? ""),
              modelCompletionTime: e.modelCompletionTime
                ? normalizeUtcTimestamp(String(e.modelCompletionTime))
                : null,
            }));

            const instruments = Array.isArray(item.instruments)
              ? (item.instruments as Array<Record<string, unknown>>)
                  .map((i) => String(i.displayName ?? ""))
                  .filter(Boolean)
              : [];

            return {
              id: String(item.activityID ?? ""),
              startTime: normalizeUtcTimestamp(String(item.startTime ?? "")),
              sourceLocation: String(item.sourceLocation ?? "Undetermined"),
              activeRegionNum:
                typeof item.activeRegionNum === "number" ? item.activeRegionNum : null,
              note: String(item.note ?? ""),
              instruments,
              speedKmS:
                primaryAnalysis && typeof primaryAnalysis.speed === "number"
                  ? primaryAnalysis.speed
                  : null,
              halfAngleDeg:
                primaryAnalysis && typeof primaryAnalysis.halfAngle === "number"
                  ? primaryAnalysis.halfAngle
                  : null,
              latitude:
                primaryAnalysis && typeof primaryAnalysis.latitude === "number"
                  ? primaryAnalysis.latitude
                  : null,
              longitude:
                primaryAnalysis && typeof primaryAnalysis.longitude === "number"
                  ? primaryAnalysis.longitude
                  : null,
              type:
                primaryAnalysis && primaryAnalysis.type
                  ? String(primaryAnalysis.type)
                  : null,
              link: String(item.link ?? "https://kauai.ccmc.gsfc.nasa.gov/DONKI/"),
              enlilPredictions,
            };
          })
          .sort((a, b) => Date.parse(b.startTime) - Date.parse(a.startTime));

        return {
          events,
          sourceTimestamp: events[0]?.startTime ?? null,
        };
      } finally {
        clearTimeout(timer);
      }
    });

    return {
      data: cached.data.events,
      health: {
        id: "nasa-donki-cme",
        name: "NASA DONKI Coronal Mass Ejections (14-Day)",
        provider: "NASA DONKI",
        url: publicUrl,
        status: cached.stale ? "degraded" : "ok",
        lastFetchedAt: new Date().toISOString(),
        sourceTimestamp: cached.data.sourceTimestamp,
        cacheAgeSeconds: cached.cacheAgeSeconds,
        latencyMs: Date.now() - started,
        recordCount: cached.data.events.length,
        error: cached.error,
      },
    };
  } catch (err) {
    return {
      data: [],
      health: {
        id: "nasa-donki-cme",
        name: "NASA DONKI Coronal Mass Ejections (14-Day)",
        provider: "NASA DONKI",
        url: publicUrl,
        status: "unavailable",
        lastFetchedAt: new Date().toISOString(),
        sourceTimestamp: null,
        cacheAgeSeconds: 0,
        latencyMs: Date.now() - started,
        recordCount: 0,
        error: err instanceof Error ? err.message : "Failed to fetch NASA DONKI CMEs",
      },
    };
  }
}
