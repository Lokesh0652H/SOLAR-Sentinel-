import { NextResponse } from "next/server";
import { runCopilotQuery } from "@/lib/ai/gemini-service";
import { checkRateLimit } from "@/lib/caching/rate-limit";
import { getLiveSpaceWeatherSnapshot } from "@/lib/noaa/snapshot-service";
import { chatRequestSchema } from "@/lib/validation/ai-schemas";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const rl = checkRateLimit(req, "ai-chat", 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Copilot rate limit exceeded. Please wait a few seconds." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }
  try {
    const body = await req.json();
    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid question payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const snapshot = await getLiveSpaceWeatherSnapshot();
    const result = await runCopilotQuery(
      snapshot,
      parsed.data.question,
      parsed.data.history ?? []
    );

    return NextResponse.json({
      ...result,
      snapshotTimestamp: snapshot.generatedAt,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Copilot query failed" },
      { status: 500 }
    );
  }
}
