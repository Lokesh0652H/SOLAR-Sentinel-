import { NextResponse } from "next/server";
import { withServerCache } from "@/lib/caching/memory-cache";

export const dynamic = "force-dynamic";

function fallbackRegionLabel(lat: number, lon: number): string {
  if (lat > 66.5) return "Arctic Polar Region";
  if (lat < -66.5) return "Antarctic Polar Region";
  if (lat >= 6 && lat <= 37 && lon >= 68 && lon <= 98) return "Indian Subcontinent";
  if (lat >= 24 && lat <= 50 && lon >= -125 && lon <= -66) return "North America";
  if (lat >= 35 && lat <= 71 && lon >= -10 && lon <= 40) return "Europe";
  return "Open Ocean / Maritime Region";
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lon = Number(searchParams.get("lon"));

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return NextResponse.json({ error: "Invalid lat/lon coordinates" }, { status: 400 });
  }

  const key = `geocode:${lat.toFixed(1)},${lon.toFixed(1)}`;
  try {
    const cached = await withServerCache(key, 3_600_000, async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&zoom=8&accept-language=en`;
        const res = await fetch(url, {
          signal: controller.signal,
          headers: { "User-Agent": "SolarSentinel/1.0 (Space Weather Observatory)" },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as {
          error?: string;
          address?: {
            city?: string;
            town?: string;
            village?: string;
            county?: string;
            state_district?: string;
            state?: string;
            region?: string;
            country?: string;
          };
          display_name?: string;
        };

        if (json.error || !json.address) {
          return {
            place: fallbackRegionLabel(lat, lon),
            city: null,
            state: null,
            country: null,
          };
        }

        const a = json.address;
        const city = a.city || a.town || a.village || a.county || a.state_district || null;
        const state = a.state || a.region || null;
        const country = a.country || null;
        const parts = [city, state, country].filter(Boolean);

        return {
          place: parts.length > 0 ? parts.join(", ") : fallbackRegionLabel(lat, lon),
          city,
          state,
          country,
        };
      } finally {
        clearTimeout(timer);
      }
    });

    return NextResponse.json(cached.data);
  } catch {
    return NextResponse.json({
      place: fallbackRegionLabel(lat, lon),
      city: null,
      state: null,
      country: null,
    });
  }
}
