import { fetchDonkiCmes } from "@/lib/nasa/donki-client";
import {
  fetchAuroraForecast,
  fetchDrapSnapshot,
  fetchEnlilTimeSeries,
  fetchKpForecast,
  fetchKpObserved,
  fetchNoaaScales,
  fetchOfficialAlerts,
  fetchProtonFlux,
  fetchSolarFlares,
  fetchSolarWindMag,
  fetchSolarWindPlasma,
  fetchXrayFlux,
} from "@/lib/noaa/noaa-client";
import { evaluateDomainImpacts } from "@/lib/risk-engine/impact-engine";
import { classifyKpIndex, classifyXrayFlux, maxSeverity } from "@/lib/scientific/thresholds";
import type { SpaceWeatherSnapshot } from "@/types/space-weather";

export async function getLiveSpaceWeatherSnapshot(): Promise<SpaceWeatherSnapshot> {
  const [
    kpRes,
    kpForecastRes,
    windRes,
    magRes,
    xrayRes,
    flaresRes,
    protonsRes,
    alertsRes,
    scalesRes,
    auroraRes,
    enlilRes,
    drapRes,
    cmeRes,
  ] = await Promise.all([
    fetchKpObserved(),
    fetchKpForecast(),
    fetchSolarWindPlasma(),
    fetchSolarWindMag(),
    fetchXrayFlux(),
    fetchSolarFlares(),
    fetchProtonFlux(),
    fetchOfficialAlerts(),
    fetchNoaaScales(),
    fetchAuroraForecast(),
    fetchEnlilTimeSeries(),
    fetchDrapSnapshot(),
    fetchDonkiCmes(),
  ]);

  const currentKp = kpRes.data.at(-1) ?? null;
  const currentWind = windRes.data.at(-1) ?? null;
  const currentMag = magRes.data.at(-1) ?? null;
  const currentXray = xrayRes.data.at(-1) ?? null;
  const currentProton = protonsRes.data.at(-1) ?? null;
  const currentScale = scalesRes.data[0] ?? null;

  const impacts = evaluateDomainImpacts({
    kp: currentKp,
    kpForecast: kpForecastRes.data,
    solarWind: currentWind,
    magField: currentMag,
    xrayFlux: currentXray,
    proton10MeV: currentProton,
    drap: drapRes.data,
    aurora: auroraRes.data,
    alerts: alertsRes.data,
  });

  const kpSev = currentKp ? classifyKpIndex(currentKp.kp).severity : "unavailable";
  const xraySev = currentXray ? classifyXrayFlux(currentXray.fluxLong).severity : "unavailable";
  const impactSevs = impacts.map((i) => i.level);
  const overallSeverity = maxSeverity([kpSev, xraySev, ...impactSevs]);

  const overallHeadline = (() => {
    const kpText = currentKp ? `Kp ${currentKp.kp.toFixed(2)} (${currentKp.noaaScale})` : "Kp unavailable";
    const windText = currentWind?.speedKmS ? `${currentWind.speedKmS.toFixed(0)} km/s wind` : "wind unavailable";
    const xrayText = currentXray ? `${currentXray.flareClass} X-ray` : "X-ray unavailable";
    if (overallSeverity === "critical" || overallSeverity === "high") {
      return `Active Space-Weather Conditions — ${kpText} · ${windText} · ${xrayText}`;
    }
    if (overallSeverity === "moderate" || overallSeverity === "elevated") {
      return `Elevated Solar-Terrestrial Activity — ${kpText} · ${windText} · ${xrayText}`;
    }
    if (overallSeverity === "unavailable") {
      return "Partial Telemetry Availability — Inspect Data Health Monitor";
    }
    return `Quiet to Unsettled Near-Earth Environment — ${kpText} · ${windText} · ${xrayText}`;
  })();

  return {
    generatedAt: new Date().toISOString(),
    overallSeverity,
    overallHeadline,
    current: {
      kp: currentKp,
      solarWind: currentWind,
      magField: currentMag,
      xrayFlux: currentXray,
      protonFlux10MeV: currentProton,
      noaaScales: currentScale,
      drap: drapRes.data,
    },
    series: {
      kpObserved: kpRes.data,
      kpForecast: kpForecastRes.data,
      solarWind: windRes.data,
      magField: magRes.data,
      xrayFlux: xrayRes.data,
      protons: protonsRes.data,
      enlil: enlilRes.data,
    },
    events: {
      flares: flaresRes.data,
      cmes: cmeRes.data,
      alerts: alertsRes.data,
    },
    aurora: auroraRes.data,
    noaaScaleForecast: scalesRes.data,
    impacts,
    health: [
      kpRes.health,
      kpForecastRes.health,
      windRes.health,
      magRes.health,
      xrayRes.health,
      flaresRes.health,
      protonsRes.health,
      alertsRes.health,
      scalesRes.health,
      auroraRes.health,
      enlilRes.health,
      drapRes.health,
      cmeRes.health,
    ],
  };
}
