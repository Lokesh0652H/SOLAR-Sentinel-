import { NextResponse } from "next/server";
import { fetchDonkiCmes } from "@/lib/nasa/donki-client";
import { fetchEnlilTimeSeries } from "@/lib/noaa/noaa-client";

export const dynamic = "force-dynamic";

export async function GET() {
  const [cmes, enlil] = await Promise.all([fetchDonkiCmes(), fetchEnlilTimeSeries()]);
  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    cmes: cmes.data,
    enlil: enlil.data,
    health: [cmes.health, enlil.health],
  });
}
