import { NextResponse } from "next/server";
import { fetchAuroraForecast, fetchKpObserved } from "@/lib/noaa/noaa-client";

export const dynamic = "force-dynamic";

export async function GET() {
  const [aurora, kp] = await Promise.all([fetchAuroraForecast(), fetchKpObserved()]);
  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    aurora: aurora.data,
    latestKp: kp.data.at(-1) ?? null,
    health: [aurora.health, kp.health],
  });
}
