import { withServerCache } from "@/lib/caching/memory-cache";
import {
  classifyKpIndex,
  classifyXrayFlux,
  normalizeUtcTimestamp,
  parseOfficialAlert,
} from "@/lib/scientific/thresholds";
import type {
  AuroraForecast,
  DataSourceHealth,
  DrapSnapshot,
  EnlilTimeSeriesPoint,
  KpForecastPoint,
  KpObservation,
  MagFieldPoint,
  NoaaScaleDay,
  OfficialAlert,
  ProtonFluxPoint,
  SolarFlareEvent,
  SolarWindPoint,
  XrayFluxPoint,
} from "@/types/space-weather";

export const NOAA_ENDPOINTS = {
  kpObserved: "https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json",
  kpForecast: "https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json",
  solarWindPlasma: "https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json",
  solarWindMag: "https://services.swpc.noaa.gov/json/rtsw/rtsw_mag_1m.json",
  xrayFlux: "https://services.swpc.noaa.gov/json/goes/primary/xrays-7-day.json",
  xrayFlares: "https://services.swpc.noaa.gov/json/goes/primary/xray-flares-7-day.json",
  protons: "https://services.swpc.noaa.gov/json/goes/primary/integral-protons-7-day.json",
  alerts: "https://services.swpc.noaa.gov/products/alerts.json",
  scales: "https://services.swpc.noaa.gov/products/noaa-scales.json",
  aurora: "https://services.swpc.noaa.gov/json/ovation_aurora_latest.json",
  enlil: "https://services.swpc.noaa.gov/json/enlil_time_series.json",
  drap: "https://services.swpc.noaa.gov/text/drap_global_frequencies.txt",
} as const;

async function fetchWithTimeout(url: string, timeoutMs = 9000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
      headers: {
        "User-Agent": "SolarSentinel/1.0 (Space Weather Intelligence Platform)",
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return res;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson<T>(url: string, timeoutMs = 9000): Promise<T> {
  const res = await fetchWithTimeout(url, timeoutMs);
  return (await res.json()) as T;
}

async function fetchText(url: string, timeoutMs = 9000): Promise<string> {
  const res = await fetchWithTimeout(url, timeoutMs);
  return await res.text();
}

function downsample<T>(items: T[], maxItems: number): T[] {
  if (items.length <= maxItems) return items;
  const step = Math.ceil(items.length / maxItems);
  const out: T[] = [];
  for (let i = 0; i < items.length; i += step) {
    out.push(items[i]);
  }
  const last = items[items.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  return out;
}

export interface NoaaSourceResult<T> {
  data: T;
  health: DataSourceHealth;
}

async function safeCachedFetch<T>(
  id: string,
  name: string,
  url: string,
  ttlMs: number,
  fallbackValue: T,
  loader: () => Promise<{ data: T; sourceTimestamp: string | null; count: number }>
): Promise<NoaaSourceResult<T>> {
  const started = Date.now();
  try {
    const cached = await withServerCache(id, ttlMs, loader);
    return {
      data: cached.data.data,
      health: {
        id,
        name,
        provider: "NOAA SWPC",
        url,
        status: cached.stale ? "degraded" : "ok",
        lastFetchedAt: new Date().toISOString(),
        sourceTimestamp: cached.data.sourceTimestamp,
        cacheAgeSeconds: cached.cacheAgeSeconds,
        latencyMs: Date.now() - started,
        recordCount: cached.data.count,
        error: cached.error,
      },
    };
  } catch (err) {
    return {
      data: fallbackValue,
      health: {
        id,
        name,
        provider: "NOAA SWPC",
        url,
        status: "unavailable",
        lastFetchedAt: new Date().toISOString(),
        sourceTimestamp: null,
        cacheAgeSeconds: 0,
        latencyMs: Date.now() - started,
        recordCount: 0,
        error: err instanceof Error ? err.message : "Failed to fetch NOAA endpoint",
      },
    };
  }
}

export async function fetchKpObserved(): Promise<NoaaSourceResult<KpObservation[]>> {
  return safeCachedFetch(
    "noaa-kp-observed",
    "Planetary Kp Index (Observed)",
    NOAA_ENDPOINTS.kpObserved,
    180_000,
    [],
    async () => {
      const raw = await fetchJson<unknown[]>(NOAA_ENDPOINTS.kpObserved);
      const list: KpObservation[] = [];

      for (const row of raw) {
        if (Array.isArray(row)) {
          if (row[0] === "time_tag") continue;
          const kp = Number(row[1]);
          if (Number.isNaN(kp)) continue;
          const cls = classifyKpIndex(kp);
          list.push({
            timestamp: normalizeUtcTimestamp(String(row[0])),
            kp,
            aRunning: row[2] != null ? Number(row[2]) : null,
            stationCount: row[3] != null ? Number(row[3]) : null,
            classification: cls.classification,
            noaaScale: cls.noaaScale,
          });
        } else if (row && typeof row === "object") {
          const obj = row as Record<string, unknown>;
          const kp = Number(obj.Kp ?? obj.kp);
          if (Number.isNaN(kp)) continue;
          const cls = classifyKpIndex(kp);
          list.push({
            timestamp: normalizeUtcTimestamp(String(obj.time_tag ?? "")),
            kp,
            aRunning: obj.a_running != null ? Number(obj.a_running) : null,
            stationCount: obj.station_count != null ? Number(obj.station_count) : null,
            classification: cls.classification,
            noaaScale: cls.noaaScale,
          });
        }
      }

      list.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
      return {
        data: list,
        sourceTimestamp: list.at(-1)?.timestamp ?? null,
        count: list.length,
      };
    }
  );
}

export async function fetchKpForecast(): Promise<NoaaSourceResult<KpForecastPoint[]>> {
  return safeCachedFetch(
    "noaa-kp-forecast",
    "Planetary Kp Forecast (3-Day)",
    NOAA_ENDPOINTS.kpForecast,
    300_000,
    [],
    async () => {
      const raw = await fetchJson<unknown[]>(NOAA_ENDPOINTS.kpForecast);
      const list: KpForecastPoint[] = [];

      for (const row of raw) {
        if (Array.isArray(row)) {
          if (row[0] === "time_tag") continue;
          const kp = Number(row[1]);
          if (Number.isNaN(kp)) continue;
          const obsRaw = String(row[2] ?? "predicted").toLowerCase();
          list.push({
            timestamp: normalizeUtcTimestamp(String(row[0])),
            kp,
            observedType:
              obsRaw === "observed" ? "observed" : obsRaw === "estimated" ? "estimated" : "predicted",
            noaaScale: row[3] ? String(row[3]) : null,
          });
        } else if (row && typeof row === "object") {
          const obj = row as Record<string, unknown>;
          const kp = Number(obj.kp ?? obj.Kp);
          if (Number.isNaN(kp)) continue;
          const obsRaw = String(obj.observed ?? "predicted").toLowerCase();
          list.push({
            timestamp: normalizeUtcTimestamp(String(obj.time_tag ?? "")),
            kp,
            observedType:
              obsRaw === "observed" ? "observed" : obsRaw === "estimated" ? "estimated" : "predicted",
            noaaScale: obj.noaa_scale ? String(obj.noaa_scale) : null,
          });
        }
      }

      list.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
      return {
        data: list,
        sourceTimestamp: list.at(-1)?.timestamp ?? null,
        count: list.length,
      };
    }
  );
}

export async function fetchSolarWindPlasma(): Promise<NoaaSourceResult<SolarWindPoint[]>> {
  return safeCachedFetch(
    "noaa-rtsw-wind",
    "RTSW Solar Wind Plasma (1-min)",
    NOAA_ENDPOINTS.solarWindPlasma,
    15_000,
    [],
    async () => {
      const raw = await fetchJson<Array<Record<string, unknown>>>(NOAA_ENDPOINTS.solarWindPlasma);
      const activeOnly = raw.filter((r) => r.active === true);
      const sourceRows = activeOnly.length > 0 ? activeOnly : raw;

      const parsed: SolarWindPoint[] = sourceRows
        .map((r) => ({
          timestamp: normalizeUtcTimestamp(String(r.time_tag ?? "")),
          speedKmS: typeof r.proton_speed === "number" ? r.proton_speed : null,
          densityPerCm3: typeof r.proton_density === "number" ? r.proton_density : null,
          temperatureK: typeof r.proton_temperature === "number" ? r.proton_temperature : null,
          source: String(r.source ?? "DSCOVR/ACE"),
          active: Boolean(r.active),
        }))
        .filter((p) => p.speedKmS !== null || p.densityPerCm3 !== null)
        .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));

      const trimmed = downsample(parsed.slice(-720), 160);
      return {
        data: trimmed,
        sourceTimestamp: trimmed.at(-1)?.timestamp ?? null,
        count: parsed.length,
      };
    }
  );
}

export async function fetchSolarWindMag(): Promise<NoaaSourceResult<MagFieldPoint[]>> {
  return safeCachedFetch(
    "noaa-rtsw-mag",
    "RTSW Interplanetary Magnetic Field (1-min)",
    NOAA_ENDPOINTS.solarWindMag,
    15_000,
    [],
    async () => {
      const raw = await fetchJson<Array<Record<string, unknown>>>(NOAA_ENDPOINTS.solarWindMag);
      const activeOnly = raw.filter((r) => r.active === true);
      const sourceRows = activeOnly.length > 0 ? activeOnly : raw;

      const parsed: MagFieldPoint[] = sourceRows
        .map((r) => {
          const bzVal =
            typeof r.bz_gsm === "number"
              ? r.bz_gsm
              : typeof r.bz_gse === "number"
                ? r.bz_gse
                : null;
          return {
            timestamp: normalizeUtcTimestamp(String(r.time_tag ?? "")),
            bt: typeof r.bt === "number" ? r.bt : null,
            bx: typeof r.bx_gsm === "number" ? r.bx_gsm : typeof r.bx_gse === "number" ? r.bx_gse : null,
            by: typeof r.by_gsm === "number" ? r.by_gsm : typeof r.by_gse === "number" ? r.by_gse : null,
            bz: bzVal,
            source: String(r.source ?? "DSCOVR/ACE"),
            active: Boolean(r.active),
          };
        })
        .filter((p) => p.bt !== null || p.bz !== null)
        .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));

      const trimmed = downsample(parsed.slice(-720), 160);
      return {
        data: trimmed,
        sourceTimestamp: trimmed.at(-1)?.timestamp ?? null,
        count: parsed.length,
      };
    }
  );
}

export async function fetchXrayFlux(): Promise<NoaaSourceResult<XrayFluxPoint[]>> {
  return safeCachedFetch(
    "noaa-goes-xrays",
    "GOES Primary X-Ray Flux (7-Day)",
    NOAA_ENDPOINTS.xrayFlux,
    20_000,
    [],
    async () => {
      const raw = await fetchJson<Array<Record<string, unknown>>>(NOAA_ENDPOINTS.xrayFlux, 12000);
      const byTime = new Map<string, { short: number | null; long: number | null; sat: number }>();

      for (const row of raw) {
        const ts = normalizeUtcTimestamp(String(row.time_tag ?? ""));
        const energy = String(row.energy ?? "");
        const flux = typeof row.flux === "number" ? row.flux : null;
        const sat = typeof row.satellite === "number" ? row.satellite : 18;
        const entry = byTime.get(ts) ?? { short: null, long: null, sat };
        if (energy.includes("0.05")) entry.short = flux;
        if (energy.includes("0.1")) entry.long = flux;
        byTime.set(ts, entry);
      }

      const series: XrayFluxPoint[] = Array.from(byTime.entries())
        .map(([timestamp, val]) => ({
          timestamp,
          fluxShort: val.short,
          fluxLong: val.long,
          flareClass: classifyXrayFlux(val.long).flareClass,
          satellite: val.sat,
        }))
        .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));

      const sampled = downsample(series, 220);
      return {
        data: sampled,
        sourceTimestamp: sampled.at(-1)?.timestamp ?? null,
        count: series.length,
      };
    }
  );
}

export async function fetchSolarFlares(): Promise<NoaaSourceResult<SolarFlareEvent[]>> {
  return safeCachedFetch(
    "noaa-goes-flares",
    "GOES X-Ray Flare Events (7-Day)",
    NOAA_ENDPOINTS.xrayFlares,
    180_000,
    [],
    async () => {
      const raw = await fetchJson<Array<Record<string, unknown>>>(NOAA_ENDPOINTS.xrayFlares);
      const events: SolarFlareEvent[] = raw
        .map((r, idx) => {
          const begin = normalizeUtcTimestamp(String(r.begin_time ?? r.time_tag ?? ""));
          const maxT = normalizeUtcTimestamp(String(r.max_time ?? r.begin_time ?? r.time_tag ?? ""));
          const endT = r.end_time ? normalizeUtcTimestamp(String(r.end_time)) : null;
          const maxClass = String(r.max_class ?? r.current_class ?? "Unknown");
          const sat = typeof r.satellite === "number" ? r.satellite : 18;
          return {
            id: `FLARE-${sat}-${begin.replace(/[^0-9]/g, "").slice(0, 12)}-${idx}`,
            beginTime: begin,
            maxTime: maxT,
            endTime: endT,
            maxClass,
            currentClass: r.current_class ? String(r.current_class) : null,
            satellite: sat,
            maxXrlong: typeof r.max_xrlong === "number" ? r.max_xrlong : null,
            source: `GOES-${sat} XRS`,
            sourceUrl: NOAA_ENDPOINTS.xrayFlares,
          };
        })
        .sort((a, b) => Date.parse(b.maxTime) - Date.parse(a.maxTime));

      return {
        data: events,
        sourceTimestamp: events[0]?.maxTime ?? null,
        count: events.length,
      };
    }
  );
}

export async function fetchProtonFlux(): Promise<NoaaSourceResult<ProtonFluxPoint[]>> {
  return safeCachedFetch(
    "noaa-goes-protons",
    "GOES Integral Proton Flux (7-Day)",
    NOAA_ENDPOINTS.protons,
    180_000,
    [],
    async () => {
      const raw = await fetchJson<Array<Record<string, unknown>>>(NOAA_ENDPOINTS.protons, 12000);
      const tenMev = raw
        .filter((r) => String(r.energy ?? "").includes(">=10 MeV"))
        .map((r) => ({
          timestamp: normalizeUtcTimestamp(String(r.time_tag ?? "")),
          energy: String(r.energy ?? ">=10 MeV"),
          flux: typeof r.flux === "number" ? r.flux : 0,
          satellite: typeof r.satellite === "number" ? r.satellite : 18,
        }))
        .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));

      const sampled = downsample(tenMev, 160);
      return {
        data: sampled,
        sourceTimestamp: sampled.at(-1)?.timestamp ?? null,
        count: tenMev.length,
      };
    }
  );
}

export async function fetchOfficialAlerts(): Promise<NoaaSourceResult<OfficialAlert[]>> {
  return safeCachedFetch(
    "noaa-alerts",
    "NOAA SWPC Official Alerts & Warnings",
    NOAA_ENDPOINTS.alerts,
    20_000,
    [],
    async () => {
      const raw = await fetchJson<Array<{ product_id: string; issue_datetime: string; message: string }>>(
        NOAA_ENDPOINTS.alerts
      );
      const alerts = raw
        .slice(0, 60)
        .map((item, idx) => parseOfficialAlert(item, idx))
        .sort((a, b) => Date.parse(b.issueDatetime) - Date.parse(a.issueDatetime));

      return {
        data: alerts,
        sourceTimestamp: alerts[0]?.issueDatetime ?? null,
        count: alerts.length,
      };
    }
  );
}

export async function fetchNoaaScales(): Promise<NoaaSourceResult<NoaaScaleDay[]>> {
  return safeCachedFetch(
    "noaa-scales",
    "NOAA R / S / G Space Weather Scales",
    NOAA_ENDPOINTS.scales,
    180_000,
    [],
    async () => {
      const raw = await fetchJson<Record<string, Record<string, unknown>>>(NOAA_ENDPOINTS.scales);
      const days: NoaaScaleDay[] = Object.entries(raw)
        .map(([k, v]) => {
          const rObj = (v.R as Record<string, unknown>) ?? {};
          const sObj = (v.S as Record<string, unknown>) ?? {};
          const gObj = (v.G as Record<string, unknown>) ?? {};
          const toNum = (val: unknown) =>
            val !== null && val !== undefined && val !== "" && !Number.isNaN(Number(val))
              ? Number(val)
              : null;
          return {
            dayOffset: Number(k),
            dateStamp: String(v.DateStamp ?? ""),
            timeStamp: String(v.TimeStamp ?? ""),
            r: {
              scale: toNum(rObj.Scale),
              text: rObj.Text ? String(rObj.Text) : null,
              minorProb: toNum(rObj.MinorProb),
              majorProb: toNum(rObj.MajorProb),
            },
            s: {
              scale: toNum(sObj.Scale),
              text: sObj.Text ? String(sObj.Text) : null,
              prob: toNum(sObj.Prob),
            },
            g: {
              scale: toNum(gObj.Scale),
              text: gObj.Text ? String(gObj.Text) : null,
            },
          };
        })
        .sort((a, b) => a.dayOffset - b.dayOffset);

      const first = days[0];
      const srcTs =
        first && first.dateStamp
          ? normalizeUtcTimestamp(`${first.dateStamp}T${first.timeStamp || "00:00:00"}Z`)
          : null;

      return {
        data: days,
        sourceTimestamp: srcTs,
        count: days.length,
      };
    }
  );
}

export async function fetchAuroraForecast(): Promise<NoaaSourceResult<AuroraForecast | null>> {
  return safeCachedFetch(
    "noaa-aurora-ovation",
    "NOAA OVATION Aurora Forecast",
    NOAA_ENDPOINTS.aurora,
    300_000,
    null,
    async () => {
      const raw = await fetchJson<{
        "Observation Time"?: string;
        "Forecast Time"?: string;
        coordinates?: Array<[number, number, number]>;
      }>(NOAA_ENDPOINTS.aurora, 12000);

      const coords = raw.coordinates ?? [];
      let maxProb = 0;
      let activeCount = 0;
      let peakLat: number | null = null;
      const filtered: AuroraForecast["coordinates"] = [];

      for (let i = 0; i < coords.length; i++) {
        const [lonRaw, lat, prob] = coords[i];
        if (prob > maxProb) maxProb = prob;
        if (prob >= 10) {
          activeCount++;
          if (lat > 0 && (peakLat === null || lat < peakLat)) {
            peakLat = lat;
          }
        }
        if (prob >= 5 && i % 3 === 0) {
          const lon = lonRaw > 180 ? lonRaw - 360 : lonRaw;
          filtered.push({ lon, lat, probability: prob });
        }
      }

      const forecast: AuroraForecast = {
        observationTime: normalizeUtcTimestamp(raw["Observation Time"]),
        forecastTime: normalizeUtcTimestamp(raw["Forecast Time"]),
        maxProbability: maxProb,
        activePointsCount: activeCount,
        northernPeakLat: peakLat,
        coordinates: filtered.slice(0, 2400),
        sourceUrl: NOAA_ENDPOINTS.aurora,
      };

      return {
        data: forecast,
        sourceTimestamp: forecast.forecastTime,
        count: coords.length,
      };
    }
  );
}

export async function fetchEnlilTimeSeries(): Promise<NoaaSourceResult<EnlilTimeSeriesPoint[]>> {
  return safeCachedFetch(
    "noaa-enlil-ts",
    "NOAA WSA-Enlil Solar Wind Model",
    NOAA_ENDPOINTS.enlil,
    300_000,
    [],
    async () => {
      const raw = await fetchJson<Array<Record<string, unknown>>>(NOAA_ENDPOINTS.enlil);
      const parsed: EnlilTimeSeriesPoint[] = raw
        .map((r) => {
          const br = Number(r.b_r ?? 0);
          const bt = Number(r.b_theta ?? 0);
          const bp = Number(r.b_phi ?? 0);
          return {
            timestamp: normalizeUtcTimestamp(String(r.time_tag ?? "")),
            densityPerCm3: Number(r.earth_particles_per_cm3 ?? 0),
            speedKmS: Number(r.v_r ?? 0),
            temperatureK: Number(r.temperature ?? 0),
            bTotalNT: Number(Math.sqrt(br * br + bt * bt + bp * bp).toFixed(2)),
          };
        })
        .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));

      const sampled = downsample(parsed, 140);
      return {
        data: sampled,
        sourceTimestamp: sampled.at(-1)?.timestamp ?? null,
        count: parsed.length,
      };
    }
  );
}

export async function fetchDrapSnapshot(): Promise<NoaaSourceResult<DrapSnapshot | null>> {
  return safeCachedFetch(
    "noaa-drap",
    "NOAA D-RAP HF Absorption Grid",
    NOAA_ENDPOINTS.drap,
    180_000,
    null,
    async () => {
      const text = await fetchText(NOAA_ENDPOINTS.drap);
      const validMatch = text.match(/Product Valid At\s*:\s*([^\n\r]+)/i);
      const validAt = validMatch ? normalizeUtcTimestamp(validMatch[1].replace("UTC", "").trim() + "Z") : null;

      let maxFreq = 0;
      let affectedCells = 0;
      let peakLat: number | null = null;
      let peakLon: number | null = null;
      let longitudes: number[] = [];

      for (const line of text.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        if (trimmed.startsWith("---")) continue;

        if (!trimmed.includes("|")) {
          const maybeLons = trimmed.split(/\s+/).map(Number);
          if (maybeLons.length >= 4 && maybeLons.every((n) => !Number.isNaN(n))) {
            longitudes = maybeLons;
          }
          continue;
        }

        const parts = trimmed.split("|");
        if (parts.length < 2) continue;
        const lat = Number(parts[0].trim());
        const nums = parts[1].trim().split(/\s+/).map(Number);
        for (let ci = 0; ci < nums.length; ci++) {
          const n = nums[ci];
          if (!Number.isNaN(n) && n > 0) {
            affectedCells++;
            if (n > maxFreq) {
              maxFreq = n;
              peakLat = Number.isNaN(lat) ? null : lat;
              peakLon = longitudes[ci] !== undefined ? longitudes[ci] : null;
            }
          }
        }
      }

      const regionSummary =
        maxFreq <= 0
          ? "No elevated D-region absorption cells detected globally"
          : peakLat !== null && peakLon !== null
            ? `Peak ${maxFreq.toFixed(1)} MHz near ${Math.abs(peakLat)}°${peakLat >= 0 ? "N" : "S"}, ${Math.abs(peakLon)}°${peakLon >= 0 ? "E" : "W"}`
            : `Peak ${maxFreq.toFixed(1)} MHz across ${affectedCells} grid cells`;

      const statusNote =
        maxFreq >= 15
          ? `Elevated D-region absorption (${regionSummary}); sunlit HF bands below ${maxFreq.toFixed(1)} MHz may attenuate.`
          : maxFreq >= 5
            ? `Mild localized HF absorption (${regionSummary}).`
            : "Normal quiet D-region conditions; minimal HF absorption observed.";

      return {
        data: {
          validAt,
          maxFrequencyMHz: maxFreq,
          affectedCells,
          peakLatitude: peakLat,
          peakLongitude: peakLon,
          regionSummary,
          statusNote,
          sourceUrl: NOAA_ENDPOINTS.drap,
        },
        sourceTimestamp: validAt,
        count: affectedCells,
      };
    }
  );
}
