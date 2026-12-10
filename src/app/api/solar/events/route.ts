import { NextResponse } from "next/server";
import { fetchDonkiCmes } from "@/lib/nasa/donki-client";
import { fetchOfficialAlerts, fetchSolarFlares } from "@/lib/noaa/noaa-client";

export const dynamic = "force-dynamic";

export async function GET() {
  const [flares, cmes, alerts] = await Promise.all([
    fetchSolarFlares(),
    fetchDonkiCmes(),
    fetchOfficialAlerts(),
  ]);

  const cmeTimestamps = cmes.data.map((c) => ({
    id: c.id,
    ms: Date.parse(c.startTime),
  }));

  const findCorrelatedCme = (flareMs: number) => {
    const match = cmeTimestamps.find((c) => Math.abs(c.ms - flareMs) <= 120 * 60 * 1000);
    return match ? `Temporally near CME ${match.id} (±120m)` : null;
  };

  const timeline = [
    ...flares.data.map((f) => ({
      id: f.id,
      type: "flare" as const,
      timestamp: f.maxTime,
      title: `GOES Solar Flare ${f.maxClass}`,
      subtitle: `Begin ${f.beginTime} · Satellite GOES-${f.satellite}`,
      correlationNote: findCorrelatedCme(Date.parse(f.maxTime)),
      severity: f.maxClass.startsWith("X")
        ? "high"
        : f.maxClass.startsWith("M")
          ? "moderate"
          : "quiet",
      source: f.source,
      sourceUrl: f.sourceUrl,
      raw: f,
    })),
    ...cmes.data.map((c) => ({
      id: c.id,
      type: "cme" as const,
      timestamp: c.startTime,
      title: `DONKI CME ${c.speedKmS ? `${c.speedKmS} km/s` : "Observed"}`,
      subtitle: `${c.sourceLocation || "Solar disk"} · Width ${c.halfAngleDeg ? `${c.halfAngleDeg * 2}°` : "N/A"}`,
      correlationNote: null as string | null,
      severity: (c.speedKmS ?? 0) >= 1000 ? "high" : (c.speedKmS ?? 0) >= 600 ? "elevated" : "quiet",
      source: "NASA DONKI",
      sourceUrl: c.link,
      raw: c,
    })),
    ...alerts.data.slice(0, 20).map((a) => ({
      id: a.id,
      type: "alert" as const,
      timestamp: a.issueDatetime,
      title: a.title,
      subtitle: `${a.code} · ${a.category}`,
      correlationNote: null as string | null,
      severity: a.severity,
      source: "NOAA SWPC Alerts",
      sourceUrl: a.sourceUrl,
      raw: a,
    })),
  ].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    flares: flares.data,
    cmes: cmes.data,
    alerts: alerts.data,
    timeline,
    health: [flares.health, cmes.health, alerts.health],
  });
}
