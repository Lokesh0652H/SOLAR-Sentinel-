import { NextResponse } from "next/server";
import {
  fetchKpObserved,
  fetchProtonFlux,
  fetchSolarWindMag,
  fetchSolarWindPlasma,
  fetchXrayFlux,
} from "@/lib/noaa/noaa-client";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const hoursParam = Number(searchParams.get("hours") ?? "168");
  const hours = Number.isFinite(hoursParam) && hoursParam > 0 ? Math.min(hoursParam, 168) : 168;
  const cutoff = Date.now() - hours * 3600 * 1000;

  const [kp, wind, mag, xray, protons] = await Promise.all([
    fetchKpObserved(),
    fetchSolarWindPlasma(),
    fetchSolarWindMag(),
    fetchXrayFlux(),
    fetchProtonFlux(),
  ]);

  const filterByTime = <T extends { timestamp: string }>(arr: T[]) =>
    arr.filter((item) => Date.parse(item.timestamp) >= cutoff);

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    windowHours: hours,
    kpObserved: filterByTime(kp.data),
    solarWind: filterByTime(wind.data),
    magField: filterByTime(mag.data),
    xrayFlux: filterByTime(xray.data),
    protons: filterByTime(protons.data),
    health: [kp.health, wind.health, mag.health, xray.health, protons.health],
  });
}
