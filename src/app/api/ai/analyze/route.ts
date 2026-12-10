import { NextResponse } from "next/server";
import { runStructuredGeminiAnalysis } from "@/lib/ai/gemini-service";
import { checkRateLimit } from "@/lib/caching/rate-limit";
import { getLiveSpaceWeatherSnapshot } from "@/lib/noaa/snapshot-service";
import { analyzeRequestSchema } from "@/lib/validation/ai-schemas";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const rl = checkRateLimit(req, "ai-analyze", 24, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded for AI analysis. Please retry shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = analyzeRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid analysis request payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const snapshot = await getLiveSpaceWeatherSnapshot();
    const { focus, eventId, eventType, customPromptContext } = parsed.data;

    let instruction =
      "Translate the current live NOAA/NASA observations and deterministic domain assessments into an accurate, accessible, source-grounded scientific intelligence assessment.";

    if (focus === "event" && eventId) {
      const flare = snapshot.events.flares.find((f) => f.id === eventId);
      const cme = snapshot.events.cmes.find((c) => c.id === eventId);
      const alert = snapshot.events.alerts.find((a) => a.id === eventId);
      const target = flare ?? cme ?? alert;
      instruction = `Provide an accessible, evidence-grounded scientific explanation of the selected ${eventType ?? "space-weather"} event (${eventId}): ${JSON.stringify(target ?? "Event not found in active 7-14 day window")}.`;
    } else if (focus === "comparison") {
      instruction = `Compare recent solar-terrestrial trends across the available 7-day telemetry window and explain notable shifts. Context: ${customPromptContext ?? "7-day comparison"}`;
    } else if (customPromptContext) {
      instruction = `${instruction} Additional context: ${customPromptContext}`;
    }

    const analysis = await runStructuredGeminiAnalysis(snapshot, instruction);
    return NextResponse.json({
      analysis,
      snapshotTimestamp: snapshot.generatedAt,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to run AI analysis" },
      { status: 500 }
    );
  }
}
