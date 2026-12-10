import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import zlib from "node:zlib";
import type { OfficialAlert, SavedReportRecord } from "@/types/space-weather";

const DATA_DIR = path.join(process.cwd(), ".solar-sentinel-data");
const REPORTS_FILE = path.join(DATA_DIR, "reports.json");
const ALERTS_FILE = path.join(DATA_DIR, "alert-history.json");

const memStore = globalThis as unknown as {
  __solarSentinelReports?: Map<string, SavedReportRecord>;
  __solarSentinelAlertHistory?: Map<string, OfficialAlert>;
};

const reportsMemory =
  memStore.__solarSentinelReports ?? (memStore.__solarSentinelReports = new Map());
const alertsMemory =
  memStore.__solarSentinelAlertHistory ?? (memStore.__solarSentinelAlertHistory = new Map());

async function ensureDir() {
  try {
    await mkdir(DATA_DIR, { recursive: true });
  } catch {
    // Read-only fallback handled cleanly via in-memory store
  }
}

/**
 * Encodes a compact, serverless-proof shareable token for a SavedReportRecord
 * so shared URLs work even across stateless Vercel cold starts without an external DB.
 */
export function encodeCompactReportToken(record: SavedReportRecord): string {
  const compact = {
    id: record.id,
    title: record.title,
    createdAt: record.createdAt,
    snapshotTimestamp: record.snapshotTimestamp,
    eventRefId: record.eventRefId,
    overallSeverity: record.overallSeverity,
    summary: record.summary,
    current: record.snapshot.current,
    impacts: record.snapshot.impacts.map((imp) => ({
      domain: imp.domain,
      title: imp.title,
      level: imp.level,
      statusLabel: imp.statusLabel,
      confidence: imp.confidence,
      summary: imp.summary,
      limitations: imp.limitations,
      whatToMonitor: imp.whatToMonitor,
      evidence: imp.evidence.slice(0, 2),
    })),
    aiSummary: record.aiAnalysis?.summary ?? null,
    aiModel: record.aiAnalysis?.modelUsed ?? null,
  };
  const deflated = zlib.deflateRawSync(Buffer.from(JSON.stringify(compact), "utf8"));
  return deflated.toString("base64url");
}

export function decodeCompactReportToken(token: string): SavedReportRecord | null {
  try {
    const raw = zlib.inflateRawSync(Buffer.from(token, "base64url")).toString("utf8");
    const parsed = JSON.parse(raw) as {
      id: string;
      title: string;
      createdAt: string;
      snapshotTimestamp: string;
      eventRefId?: string;
      overallSeverity: SavedReportRecord["overallSeverity"];
      summary: string;
      current: SavedReportRecord["snapshot"]["current"];
      impacts: SavedReportRecord["snapshot"]["impacts"];
      aiSummary: string | null;
      aiModel: string | null;
    };

    return {
      id: parsed.id,
      title: parsed.title,
      createdAt: parsed.createdAt,
      snapshotTimestamp: parsed.snapshotTimestamp,
      eventRefId: parsed.eventRefId,
      overallSeverity: parsed.overallSeverity,
      summary: parsed.summary,
      snapshot: {
        generatedAt: parsed.snapshotTimestamp,
        overallSeverity: parsed.overallSeverity,
        overallHeadline: parsed.summary,
        current: parsed.current,
        series: {
          kpObserved: [],
          kpForecast: [],
          solarWind: [],
          magField: [],
          xrayFlux: [],
          protons: [],
          enlil: [],
        },
        events: { flares: [], cmes: [], alerts: [] },
        aurora: null,
        noaaScaleForecast: [],
        impacts: parsed.impacts,
        health: [],
      },
      aiAnalysis: parsed.aiSummary
        ? {
            summary: parsed.aiSummary,
            conditions: [],
            impact_assessments: [],
            official_alerts: [],
            evidence: [],
            confidence: "Archived Snapshot",
            limitations: "Decoded from serverless-proof share token.",
            recommended_monitoring: [],
            generatedAt: parsed.createdAt,
            modelUsed: parsed.aiModel ?? "Solar Sentinel Archive",
            groundedOnSnapshotAt: parsed.snapshotTimestamp,
            mode: "gemini",
          }
        : null,
    };
  } catch {
    return null;
  }
}

export async function saveReportRecord(record: SavedReportRecord): Promise<SavedReportRecord> {
  reportsMemory.set(record.id, record);
  try {
    await ensureDir();
    const existing = await listReportRecords();
    const merged = [record, ...existing.filter((r) => r.id !== record.id)].slice(0, 40);
    await writeFile(REPORTS_FILE, JSON.stringify(merged, null, 2), "utf8");
  } catch {
    // Non-fatal in serverless/read-only environments
  }
  return record;
}

export async function getReportRecord(id: string): Promise<SavedReportRecord | null> {
  const inMem = reportsMemory.get(id);
  if (inMem) return inMem;
  try {
    const raw = await readFile(REPORTS_FILE, "utf8");
    const list = JSON.parse(raw) as SavedReportRecord[];
    for (const item of list) {
      reportsMemory.set(item.id, item);
    }
    return reportsMemory.get(id) ?? null;
  } catch {
    return null;
  }
}

export async function listReportRecords(): Promise<SavedReportRecord[]> {
  try {
    const raw = await readFile(REPORTS_FILE, "utf8");
    const list = JSON.parse(raw) as SavedReportRecord[];
    for (const item of list) {
      reportsMemory.set(item.id, item);
    }
  } catch {
    // Ignore when file does not exist yet
  }
  return Array.from(reportsMemory.values()).sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

/**
 * Deduplicates and persists NOAA alert records without duplicating on every refresh.
 */
export async function mergeAlertHistory(freshAlerts: OfficialAlert[]): Promise<OfficialAlert[]> {
  try {
    const raw = await readFile(ALERTS_FILE, "utf8");
    const persisted = JSON.parse(raw) as OfficialAlert[];
    for (const a of persisted) {
      const key = `${a.productId}-${a.issueDatetime}`;
      alertsMemory.set(key, a);
    }
  } catch {
    // First run
  }

  let changed = false;
  for (const alert of freshAlerts) {
    const key = `${alert.productId}-${alert.issueDatetime}`;
    if (!alertsMemory.has(key)) {
      alertsMemory.set(key, alert);
      changed = true;
    }
  }

  const all = Array.from(alertsMemory.values())
    .sort((a, b) => Date.parse(b.issueDatetime) - Date.parse(a.issueDatetime))
    .slice(0, 200);

  if (changed) {
    try {
      await ensureDir();
      await writeFile(ALERTS_FILE, JSON.stringify(all, null, 2), "utf8");
    } catch {
      // Non-fatal
    }
  }

  return all;
}
