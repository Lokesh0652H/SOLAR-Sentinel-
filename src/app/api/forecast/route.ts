import { NextResponse } from "next/server";
import { fetchDonkiCmes } from "@/lib/nasa/donki-client";
import {
  fetchEnlilTimeSeries,
  fetchKpForecast,
  fetchKpObserved,
  fetchNoaaScales,
} from "@/lib/noaa/noaa-client";

export const dynamic = "force-dynamic";

export async function GET() {
  const [kpObs, kpForecast, enlil, scales, cmes] = await Promise.all([
    fetchKpObserved(),
    fetchKpForecast(),
    fetchEnlilTimeSeries(),
    fetchNoaaScales(),
    fetchDonkiCmes(),
  ]);

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    kpObserved: kpObs.data,
    kpForecast: kpForecast.data,
    enlil: enlil.data,
    scales: scales.data,
    cmes: cmes.data.filter((c) => c.enlilPredictions.length > 0),
    health: [kpObs.health, kpForecast.health, enlil.health, scales.health, cmes.health],
  });
}
