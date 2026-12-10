import { NextResponse } from "next/server";
import { getLiveSpaceWeatherSnapshot } from "@/lib/noaa/snapshot-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await getLiveSpaceWeatherSnapshot();
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const geminiHealth = {
    id: "google-gemini-api",
    name: `Google Gemini (${process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite"})`,
    provider: "Google Gemini" as const,
    url: "https://ai.google.dev/",
    status: geminiConfigured ? ("ok" as const) : ("degraded" as const),
    lastFetchedAt: new Date().toISOString(),
    sourceTimestamp: snapshot.generatedAt,
    cacheAgeSeconds: 0,
    latencyMs: 0,
    recordCount: geminiConfigured ? 1 : 0,
    error: geminiConfigured
      ? undefined
      : "GEMINI_API_KEY not configured; deterministic Scientific Rules Engine fallback is active.",
  };

  return NextResponse.json({
    generatedAt: snapshot.generatedAt,
    sources: [...snapshot.health, geminiHealth],
  });
}
