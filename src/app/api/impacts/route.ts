import { NextResponse } from "next/server";
import { getLiveSpaceWeatherSnapshot } from "@/lib/noaa/snapshot-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await getLiveSpaceWeatherSnapshot();
  return NextResponse.json({
    generatedAt: snapshot.generatedAt,
    overallSeverity: snapshot.overallSeverity,
    overallHeadline: snapshot.overallHeadline,
    impacts: snapshot.impacts,
    current: snapshot.current,
  });
}
