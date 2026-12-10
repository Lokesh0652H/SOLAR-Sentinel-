import { NextResponse } from "next/server";
import {
  fetchProtonFlux,
  fetchSolarFlares,
  fetchSolarWindMag,
  fetchSolarWindPlasma,
  fetchXrayFlux,
} from "@/lib/noaa/noaa-client";

export const dynamic = "force-dynamic";

export async function GET() {
  const [wind, mag, xray, flares, protons] = await Promise.all([
    fetchSolarWindPlasma(),
    fetchSolarWindMag(),
    fetchXrayFlux(),
    fetchSolarFlares(),
    fetchProtonFlux(),
  ]);

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    solarWind: wind.data,
    magField: mag.data,
    xrayFlux: xray.data,
    flares: flares.data,
    protons: protons.data,
    health: [wind.health, mag.health, xray.health, flares.health, protons.health],
  });
}
