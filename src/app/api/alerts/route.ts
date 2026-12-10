import { NextResponse } from "next/server";
import { mergeAlertHistory } from "@/lib/database/report-store";
import { fetchNoaaScales, fetchOfficialAlerts } from "@/lib/noaa/noaa-client";

export const dynamic = "force-dynamic";

export async function GET() {
  const [alertsRes, scalesRes] = await Promise.all([
    fetchOfficialAlerts(),
    fetchNoaaScales(),
  ]);
  const merged = await mergeAlertHistory(alertsRes.data);
  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    alerts: merged,
    scales: scalesRes.data,
    health: [alertsRes.health, scalesRes.health],
  });
}
