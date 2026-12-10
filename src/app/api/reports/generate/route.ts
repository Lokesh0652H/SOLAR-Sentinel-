import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { runStructuredGeminiAnalysis } from "@/lib/ai/gemini-service";
import { checkRateLimit } from "@/lib/caching/rate-limit";
import {
  encodeCompactReportToken,
  listReportRecords,
  saveReportRecord,
} from "@/lib/database/report-store";
import { getLiveSpaceWeatherSnapshot } from "@/lib/noaa/snapshot-service";
import { reportGenerateSchema } from "@/lib/validation/ai-schemas";
import type { SavedReportRecord } from "@/types/space-weather";

export const dynamic = "force-dynamic";

export async function GET() {
  const reports = await listReportRecords();
  return NextResponse.json({
    reports: reports.map((r) => ({
      id: r.id,
      title: r.title,
      createdAt: r.createdAt,
      snapshotTimestamp: r.snapshotTimestamp,
      eventRefId: r.eventRefId,
      overallSeverity: r.overallSeverity,
      summary: r.summary,
    })),
  });
}

export async function POST(req: Request) {
  const rl = checkRateLimit(req, "reports-generate", 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Report generation rate limit exceeded. Please retry shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = reportGenerateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid report generation payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const snapshot = await getLiveSpaceWeatherSnapshot();
    const aiAnalysis = parsed.data.includeAi
      ? await runStructuredGeminiAnalysis(
          snapshot,
          parsed.data.eventRefId
            ? `Compile an intelligence report focused on event ${parsed.data.eventRefId} within current space-weather context.`
            : "Compile an intelligence report summarizing current solar and geomagnetic conditions, six-domain impact assessments, official warnings, and source evidence."
        )
      : null;

    const id = `RPT-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const record: SavedReportRecord = {
      id,
      title:
        parsed.data.title ??
        (parsed.data.eventRefId
          ? `Solar Sentinel Event Intelligence Report — ${parsed.data.eventRefId}`
          : `Solar Sentinel Space-Weather Intelligence Briefing`),
      createdAt: new Date().toISOString(),
      snapshotTimestamp: snapshot.generatedAt,
      eventRefId: parsed.data.eventRefId,
      overallSeverity: snapshot.overallSeverity,
      summary: aiAnalysis?.summary ?? snapshot.overallHeadline,
      snapshot,
      aiAnalysis,
    };

    await saveReportRecord(record);
    const shareToken = encodeCompactReportToken(record);
    return NextResponse.json({ report: record, shareToken });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate report" },
      { status: 500 }
    );
  }
}
