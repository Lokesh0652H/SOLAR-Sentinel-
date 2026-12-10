import { NextResponse } from "next/server";
import { runStructuredGeminiAnalysis } from "@/lib/ai/gemini-service";
import { checkRateLimit } from "@/lib/caching/rate-limit";
import { getLiveSpaceWeatherSnapshot } from "@/lib/noaa/snapshot-service";
import { briefingRequestSchema } from "@/lib/validation/ai-schemas";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const rl = checkRateLimit(req, "ai-briefing", 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Briefing rate limit exceeded. Please retry shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = briefingRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid briefing payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const snapshot = await getLiveSpaceWeatherSnapshot();
    const briefing = await runStructuredGeminiAnalysis(
      snapshot,
      `Generate a concise ${parsed.data.horizon} executive space-weather briefing summarizing observed solar activity, geomagnetic conditions, active NOAA warnings, 6-domain potential impacts, and what operators should monitor next.`
    );

    return NextResponse.json({
      horizon: parsed.data.horizon,
      briefing,
      snapshotTimestamp: snapshot.generatedAt,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate briefing" },
      { status: 500 }
    );
  }
}
