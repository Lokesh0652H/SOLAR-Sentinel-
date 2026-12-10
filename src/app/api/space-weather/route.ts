import { NextResponse } from "next/server";
import { mergeAlertHistory } from "@/lib/database/report-store";
import { getLiveSpaceWeatherSnapshot } from "@/lib/noaa/snapshot-service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await getLiveSpaceWeatherSnapshot();
    const mergedAlerts = await mergeAlertHistory(snapshot.events.alerts);
    return NextResponse.json({
      ...snapshot,
      events: {
        ...snapshot.events,
        alerts: mergedAlerts,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load live space weather snapshot" },
      { status: 500 }
    );
  }
}
