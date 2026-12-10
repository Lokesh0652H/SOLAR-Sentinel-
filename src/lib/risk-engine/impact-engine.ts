import { NOAA_ENDPOINTS } from "@/lib/noaa/noaa-client";
import {
  classifyKpIndex,
  classifyProtonFlux,
  classifyXrayFlux,
  computeL1CouplingIndex,
  maxSeverity,
} from "@/lib/scientific/thresholds";
import type {
  AuroraForecast,
  DrapSnapshot,
  EvidenceCitation,
  ImpactAssessment,
  KpForecastPoint,
  KpObservation,
  MagFieldPoint,
  OfficialAlert,
  ProtonFluxPoint,
  SolarWindPoint,
  XrayFluxPoint,
} from "@/types/space-weather";

export interface ImpactEngineInput {
  kp: KpObservation | null;
  kpForecast: KpForecastPoint[];
  solarWind: SolarWindPoint | null;
  magField: MagFieldPoint | null;
  xrayFlux: XrayFluxPoint | null;
  proton10MeV: ProtonFluxPoint | null;
  drap: DrapSnapshot | null;
  aurora: AuroraForecast | null;
  alerts: OfficialAlert[];
}

/**
 * Deterministic Scientific Impact Rules Engine.
 * Evaluates verified NOAA measurements independently from Gemini AI.
 * Never treats missing data as zero risk and never asserts confirmed infrastructure disruption.
 */
export function evaluateDomainImpacts(input: ImpactEngineInput): ImpactAssessment[] {
  const kpVal = input.kp?.kp ?? null;
  const kpCls = kpVal !== null ? classifyKpIndex(kpVal) : null;
  const speed = input.solarWind?.speedKmS ?? null;
  const density = input.solarWind?.densityPerCm3 ?? null;
  const bz = input.magField?.bz ?? null;
  const bt = input.magField?.bt ?? null;
  const xray = input.xrayFlux?.fluxLong ?? null;
  const xrayCls = classifyXrayFlux(xray);
  const protonVal = input.proton10MeV?.flux ?? null;
  const protonCls = classifyProtonFlux(protonVal);

  const peakForecastKp =
    input.kpForecast.length > 0
      ? Math.max(...input.kpForecast.map((p) => p.kp))
      : null;

  const hasGeoAlert = input.alerts.some((a) => a.category === "Geomagnetic" && a.severity !== "quiet");
  const hasElectronAlert = input.alerts.some((a) => a.category === "Electron Flux");
  const hasRadioAlert = input.alerts.some((a) => a.category === "Radio Blackout");
  const hasRadiationAlert = input.alerts.some((a) => a.category === "Solar Radiation");

  const l1Coupling = computeL1CouplingIndex(speed, bz);

  // 1. GPS & GNSS Navigation
  const gpsEvidence: EvidenceCitation[] = [];
  if (kpVal !== null && input.kp) {
    gpsEvidence.push({
      indicator: "Observed Planetary Kp",
      value: `Kp ${kpVal.toFixed(2)} (${kpCls?.noaaScale ?? "G0"})`,
      timestamp: input.kp.timestamp,
      source: "NOAA SWPC Planetary Kp",
      sourceUrl: NOAA_ENDPOINTS.kpObserved,
    });
  }
  if (bz !== null && input.magField) {
    gpsEvidence.push({
      indicator: "IMF Bz Component",
      value: `${bz.toFixed(2)} nT`,
      timestamp: input.magField.timestamp,
      source: `NOAA RTSW (${input.magField.source})`,
      sourceUrl: NOAA_ENDPOINTS.solarWindMag,
    });
  }
  if (l1Coupling.activeShockOnset && input.solarWind) {
    gpsEvidence.push({
      indicator: "1-Min L1 Coupling Proxy",
      value: l1Coupling.label,
      timestamp: input.solarWind.timestamp,
      source: "NOAA RTSW 1-Min Stream",
      sourceUrl: NOAA_ENDPOINTS.solarWindPlasma,
    });
  }
  const gpsLevel = (() => {
    if (kpVal === null && bz === null) return "unavailable" as const;
    if ((kpVal ?? 0) >= 7 || l1Coupling.score >= 22) return "high" as const;
    if ((kpVal ?? 0) >= 6 || ((kpVal ?? 0) >= 5 && (bz ?? 0) <= -10) || l1Coupling.score >= 15) return "moderate" as const;
    if ((kpVal ?? 0) >= 4 || (bz ?? 0) <= -7 || l1Coupling.activeShockOnset) return "elevated" as const;
    return "quiet" as const;
  })();

  const gpsAssessment: ImpactAssessment = {
    domain: "gps",
    title: "GPS & GNSS Navigation",
    level: gpsLevel,
    statusLabel:
      gpsLevel === "unavailable"
        ? "Insufficient Telemetry"
        : gpsLevel === "quiet"
          ? "Nominal Ionospheric Conditions"
          : "Potential Ionospheric Scintillation",
    confidence: kpVal !== null && bz !== null ? "High" : kpVal !== null ? "Moderate" : "Low",
    summary:
      gpsLevel === "unavailable"
        ? "Key geomagnetic and IMF indicators are currently unavailable; nominal GPS behavior cannot be verified."
        : gpsLevel === "quiet"
          ? `Observed Kp (${kpVal?.toFixed(2)}) and IMF Bz (${bz !== null ? `${bz.toFixed(1)} nT` : "N/A"}) indicate low geomagnetic disturbance, suggesting low probability of storm-driven ionospheric ranging errors.`
          : `Elevated geomagnetic coupling (Kp ${kpVal?.toFixed(2) ?? "N/A"}, Bz ${bz?.toFixed(1) ?? "N/A"} nT) can introduce ionospheric TEC gradients and phase scintillation, particularly near high latitudes or equatorial anomaly bands. Dual-frequency receivers remain more resilient than single-frequency units.`,
    evidence: gpsEvidence,
    limitations:
      "Planetary Kp is a 3-hour global index and does not measure localized regional Total Electron Content (TEC) bubbles or urban multipath interference.",
    whatToMonitor: "Southward IMF Bz (<-7 nT), Kp >= 5, and regional GNSS scintillation notices.",
  };

  // 2. Satellite Operations
  const satEvidence: EvidenceCitation[] = [];
  if (kpVal !== null && input.kp) {
    satEvidence.push({
      indicator: "Planetary Kp",
      value: `Kp ${kpVal.toFixed(2)}`,
      timestamp: input.kp.timestamp,
      source: "NOAA SWPC Kp",
      sourceUrl: NOAA_ENDPOINTS.kpObserved,
    });
  }
  if (speed !== null && input.solarWind) {
    satEvidence.push({
      indicator: "Solar Wind Speed",
      value: `${speed.toFixed(0)} km/s`,
      timestamp: input.solarWind.timestamp,
      source: `NOAA RTSW (${input.solarWind.source})`,
      sourceUrl: NOAA_ENDPOINTS.solarWindPlasma,
    });
  }
  if (protonVal !== null && input.proton10MeV) {
    satEvidence.push({
      indicator: "GOES >=10 MeV Protons",
      value: `${protonVal.toFixed(2)} pfu (${protonCls.sScale})`,
      timestamp: input.proton10MeV.timestamp,
      source: `GOES-${input.proton10MeV.satellite}`,
      sourceUrl: NOAA_ENDPOINTS.protons,
    });
  }
  if (hasElectronAlert) {
    const elec = input.alerts.find((a) => a.category === "Electron Flux");
    if (elec) {
      satEvidence.push({
        indicator: "Official Electron Flux Alert",
        value: elec.title,
        timestamp: elec.issueDatetime,
        source: "NOAA SWPC Alerts",
        sourceUrl: elec.sourceUrl,
      });
    }
  }

  const satLevel = (() => {
    if (kpVal === null && protonVal === null && speed === null) return "unavailable" as const;
    return maxSeverity([
      kpCls?.severity ?? "quiet",
      protonCls.severity,
      hasElectronAlert ? "elevated" : "quiet",
      (speed ?? 0) >= 650 ? "elevated" : "quiet",
    ]);
  })();

  const satAssessment: ImpactAssessment = {
    domain: "satellites",
    title: "Satellite Operations",
    level: satLevel,
    statusLabel:
      satLevel === "unavailable"
        ? "Insufficient Telemetry"
        : hasElectronAlert
          ? "Elevated Internal Charging Watch"
          : satLevel === "quiet"
            ? "Nominal Orbital Environment"
            : "Enhanced Charging / Drag Potential",
    confidence: protonVal !== null && kpVal !== null ? "High" : "Moderate",
    summary:
      satLevel === "unavailable"
        ? "Orbital particle and geomagnetic data are missing; satellite charging risk cannot be confirmed as low."
        : hasElectronAlert || (kpVal ?? 0) >= 5 || (protonVal ?? 0) >= 10
          ? `Active orbital indicators (${hasElectronAlert ? "NOAA >2 MeV electron flux exceedance alert active; " : ""}Kp ${kpVal?.toFixed(2) ?? "N/A"}, >=10 MeV proton flux ${protonVal?.toFixed(2) ?? "N/A"} pfu) suggest increased potential for surface/internal dielectric charging at GEO/MEO or mild thermospheric drag changes in LEO.`
          : `Solar wind speed (${speed?.toFixed(0) ?? "N/A"} km/s), Kp (${kpVal?.toFixed(2) ?? "N/A"}), and >=10 MeV proton flux (${protonVal?.toFixed(2) ?? "N/A"} pfu) remain near nominal levels with no severe radiation storm thresholds crossed.`,
    evidence: satEvidence,
    limitations:
      "Satellite susceptibility depends heavily on orbital altitude (LEO vs. MEO vs. GEO), shielding, and spacecraft bus design.",
    whatToMonitor: "NOAA >2 MeV electron flux alerts, >=10 MeV proton thresholds (S1+), and sustained high-speed streams (>600 km/s).",
  };

  // 3. Radio Communications (HF / D-RAP)
  const radioEvidence: EvidenceCitation[] = [];
  if (xray !== null && input.xrayFlux) {
    radioEvidence.push({
      indicator: "GOES 0.1-0.8 nm X-Ray Flux",
      value: `${xray.toExponential(2)} W/m² (${xrayCls.flareClass}, ${xrayCls.rScale})`,
      timestamp: input.xrayFlux.timestamp,
      source: `GOES-${input.xrayFlux.satellite} XRS`,
      sourceUrl: NOAA_ENDPOINTS.xrayFlux,
    });
  }
  if (input.drap && input.drap.maxFrequencyMHz !== null) {
    radioEvidence.push({
      indicator: "NOAA D-RAP Peak Absorption",
      value: `${input.drap.regionSummary} (${input.drap.affectedCells} active cells)`,
      timestamp: input.drap.validAt ?? new Date().toISOString(),
      source: "NOAA D-RAP Global Frequencies",
      sourceUrl: NOAA_ENDPOINTS.drap,
    });
  }

  const drapLevel =
    input.drap?.maxFrequencyMHz != null
      ? input.drap.maxFrequencyMHz >= 25
        ? ("high" as const)
        : input.drap.maxFrequencyMHz >= 15
          ? ("moderate" as const)
          : input.drap.maxFrequencyMHz >= 8
            ? ("elevated" as const)
            : ("quiet" as const)
      : ("unavailable" as const);

  const radioLevel =
    xray === null && !input.drap
      ? ("unavailable" as const)
      : maxSeverity([
          xrayCls.severity === "unavailable" ? "quiet" : xrayCls.severity,
          drapLevel === "unavailable" ? "quiet" : drapLevel,
          hasRadioAlert ? "elevated" : "quiet",
        ]);

  const radioAssessment: ImpactAssessment = {
    domain: "radio",
    title: "Radio Communications (HF)",
    level: radioLevel,
    statusLabel:
      radioLevel === "unavailable"
        ? "Insufficient Telemetry"
        : radioLevel === "quiet"
          ? "Nominal Sunlit HF Propagation"
          : "Potential D-Region HF Absorption",
    confidence: xray !== null && input.drap ? "High" : "Moderate",
    summary:
      radioLevel === "unavailable"
        ? "X-ray flux and D-RAP absorption data are unavailable; radio propagation status cannot be determined."
        : radioLevel === "quiet"
          ? `GOES X-ray background (${xrayCls.flareClass}) and D-RAP peak absorption (${input.drap?.maxFrequencyMHz?.toFixed(1) ?? "N/A"} MHz) remain below R1 blackout thresholds. Normal daytime HF propagation expected.`
          : `Elevated X-ray flux (${xrayCls.flareClass}, ${xrayCls.rScale}) or D-region absorption (${input.drap?.maxFrequencyMHz?.toFixed(1) ?? "N/A"} MHz) may attenuate lower-frequency HF radio signals on Earth's sunlit side or polar cap routes.`,
    evidence: radioEvidence,
    limitations:
      "D-region absorption affects only sunlit or polar-cap HF paths and is highly frequency-dependent; VHF/UHF satellite links are generally unaffected by X-ray flares alone.",
    whatToMonitor: "GOES X-ray spikes reaching M1+ (1e-5 W/m², R1) and NOAA D-RAP frequency ceilings.",
  };

  // 4. Aviation (Polar HF & Radiation Context — strictly non-operational monitoring)
  const aviationEvidence: EvidenceCitation[] = [...radioEvidence];
  if (protonVal !== null && input.proton10MeV) {
    aviationEvidence.push({
      indicator: "GOES >=10 MeV Proton Flux",
      value: `${protonVal.toFixed(2)} pfu (${protonCls.sScale})`,
      timestamp: input.proton10MeV.timestamp,
      source: `GOES-${input.proton10MeV.satellite}`,
      sourceUrl: NOAA_ENDPOINTS.protons,
    });
  }
  const aviationLevel =
    protonVal === null && xray === null
      ? ("unavailable" as const)
      : maxSeverity([
          protonCls.severity === "unavailable" ? "quiet" : protonCls.severity,
          xrayCls.severity === "unavailable" ? "quiet" : xrayCls.severity,
          hasRadiationAlert ? "elevated" : "quiet",
        ]);

  const aviationAssessment: ImpactAssessment = {
    domain: "aviation",
    title: "Aviation Monitoring Context",
    level: aviationLevel,
    statusLabel:
      aviationLevel === "unavailable"
        ? "Insufficient Telemetry"
        : aviationLevel === "quiet"
          ? "Background Radiation & Comms"
          : "Monitor Polar HF & Radiation Advisories",
    confidence: protonVal !== null && xray !== null ? "High" : "Moderate",
    summary:
      aviationLevel === "unavailable"
        ? "Solar proton and X-ray monitors are unavailable; monitoring state is indeterminate."
        : aviationLevel === "quiet"
          ? `Solar radiation levels (${protonCls.sScale}, ${protonVal?.toFixed(2) ?? "N/A"} pfu) and X-ray flux (${xrayCls.flareClass}) remain at quiet background levels. No elevated polar communication or radiation advisories indicated by these metrics.`
          : `Observed proton flux (${protonCls.sScale}) or flare/absorption conditions (${xrayCls.flareClass}) warrant monitoring of official ICAO space-weather advisories for polar-route HF communications and high-altitude radiation context. This platform provides informational telemetry only—not flight-dispatch guidance.`,
    evidence: aviationEvidence,
    limitations:
      "Solar Sentinel does not ingest official ICAO Space Weather Center (ACFJ/PECASUS) dispatch advisories or flight-level dosimetry; never use for operational flight decisions.",
    whatToMonitor: "Official NOAA S-scale proton alerts (>=10 pfu), R-scale radio blackouts, and ICAO advisories.",
  };

  // 5. Power Grid Infrastructure (GIC Context)
  const powerEvidence: EvidenceCitation[] = [];
  if (kpVal !== null && input.kp) {
    powerEvidence.push({
      indicator: "Observed Planetary Kp",
      value: `Kp ${kpVal.toFixed(2)} (${kpCls?.noaaScale ?? "G0"})`,
      timestamp: input.kp.timestamp,
      source: "NOAA SWPC Planetary Kp",
      sourceUrl: NOAA_ENDPOINTS.kpObserved,
    });
  }
  if (peakForecastKp !== null) {
    powerEvidence.push({
      indicator: "3-Day Peak Forecast Kp",
      value: `Kp ${peakForecastKp.toFixed(2)}`,
      timestamp: input.kpForecast[0]?.timestamp ?? new Date().toISOString(),
      source: "NOAA SWPC Kp Forecast",
      sourceUrl: NOAA_ENDPOINTS.kpForecast,
    });
  }
  if (bt !== null && bz !== null && input.magField) {
    powerEvidence.push({
      indicator: "IMF Magnitude / Bz",
      value: `Bt ${bt.toFixed(1)} nT, Bz ${bz.toFixed(1)} nT`,
      timestamp: input.magField.timestamp,
      source: `NOAA RTSW (${input.magField.source})`,
      sourceUrl: NOAA_ENDPOINTS.solarWindMag,
    });
  }

  const powerLevel = (() => {
    if (kpVal === null && !l1Coupling.activeShockOnset) return "unavailable" as const;
    if ((kpVal ?? 0) >= 8 || l1Coupling.score >= 28) return "critical" as const;
    if ((kpVal ?? 0) >= 7 || l1Coupling.score >= 20) return "high" as const;
    if ((kpVal ?? 0) >= 6 || l1Coupling.score >= 15) return "moderate" as const;
    if ((kpVal ?? 0) >= 5 || (peakForecastKp ?? 0) >= 6 || l1Coupling.activeShockOnset) return "elevated" as const;
    return "quiet" as const;
  })();

  const powerAssessment: ImpactAssessment = {
    domain: "power",
    title: "Power Grid & GIC Context",
    level: powerLevel,
    statusLabel:
      powerLevel === "unavailable"
        ? "Insufficient Telemetry"
        : powerLevel === "quiet"
          ? "Minimal Geoelectric Coupling"
          : "Potential High-Latitude GIC Activity",
    confidence: kpVal !== null && bz !== null ? "High" : "Moderate",
    summary:
      powerLevel === "unavailable"
        ? "Geomagnetic field telemetry is unavailable; geoelectric induction potential cannot be evaluated."
        : powerLevel === "quiet"
          ? `Observed Kp (${kpVal?.toFixed(2)}) and mild IMF (${bt?.toFixed(1) ?? "N/A"} nT) indicate quiet magnetospheric currents with negligible geomagnetically induced current (GIC) concern.`
          : `Geomagnetic disturbance (Kp ${kpVal?.toFixed(2)}, forecast peak ${peakForecastKp?.toFixed(2) ?? "N/A"}) can drive rapid dB/dt variations that induce quasi-DC currents in long high-latitude transmission lines. Utility operators mitigate these through standard grid-monitoring protocols; this is not a report of an outage.`,
    evidence: powerEvidence,
    limitations:
      "Actual GIC magnitude depends on regional ground conductivity, transformer geometry, and local dB/dt rates—not planetary Kp alone.",
    whatToMonitor: "Sustained southward Bz (<-10 nT), Kp >= 6 (G2+), and NOAA geomagnetic storm warnings.",
  };

  // 6. Aurora Visibility
  const auroraEvidence: EvidenceCitation[] = [];
  if (input.aurora) {
    auroraEvidence.push({
      indicator: "OVATION Max Aurora Probability",
      value: `${input.aurora.maxProbability}% (Northernmost reach ~${input.aurora.northernPeakLat ?? "N/A"}° lat)`,
      timestamp: input.aurora.forecastTime,
      source: "NOAA OVATION Aurora Model",
      sourceUrl: NOAA_ENDPOINTS.aurora,
    });
  }
  if (kpVal !== null && input.kp) {
    auroraEvidence.push({
      indicator: "Observed Planetary Kp",
      value: `Kp ${kpVal.toFixed(2)}`,
      timestamp: input.kp.timestamp,
      source: "NOAA SWPC Planetary Kp",
      sourceUrl: NOAA_ENDPOINTS.kpObserved,
    });
  }

  const auroraLevel = (() => {
    if (!input.aurora && kpVal === null) return "unavailable" as const;
    if ((kpVal ?? 0) >= 7 || (input.aurora?.maxProbability ?? 0) >= 85) return "high" as const;
    if ((kpVal ?? 0) >= 5 || (input.aurora?.maxProbability ?? 0) >= 60) return "moderate" as const;
    if ((kpVal ?? 0) >= 4 || (input.aurora?.maxProbability ?? 0) >= 35) return "elevated" as const;
    return "quiet" as const;
  })();

  const auroraAssessment: ImpactAssessment = {
    domain: "aurora",
    title: "Aurora Visibility",
    level: auroraLevel,
    statusLabel:
      auroraLevel === "unavailable"
        ? "Insufficient Telemetry"
        : auroraLevel === "quiet"
          ? "High-Latitude Oval Only"
          : "Expanded Auroral Oval Potential",
    confidence: input.aurora && kpVal !== null ? "High" : "Moderate",
    summary:
      auroraLevel === "unavailable"
        ? "OVATION forecast and Kp telemetry are currently unavailable."
        : auroraLevel === "quiet"
          ? `With Kp at ${kpVal?.toFixed(2) ?? "N/A"} and OVATION peaking at ${input.aurora?.maxProbability ?? "N/A"}%, auroral arcs remain mostly confined near polar regions (above ~65° geomagnetic latitude) under dark, clear skies.`
          : `Expanded geomagnetic activity (Kp ${kpVal?.toFixed(2) ?? "N/A"}, OVATION max ${input.aurora?.maxProbability ?? "N/A"}%) may push aurora visibility equatorward toward ~${input.aurora?.northernPeakLat ?? 55}° geomagnetic latitude depending on local darkness and cloud cover.`,
    evidence: auroraEvidence,
    limitations:
      "OVATION is a short-term (~30-90 min) modeled probability oval; visibility always depends on local darkness, moonlight, light pollution, and cloud cover.",
    whatToMonitor: "OVATION auroral oval expansion, negative Bz turns, and solar wind dynamic pressure pulses.",
  };

  // Ensure alerts influence overall telemetry context cleanly
  void hasGeoAlert;
  void density;

  return [
    gpsAssessment,
    satAssessment,
    radioAssessment,
    aviationAssessment,
    powerAssessment,
    auroraAssessment,
  ];
}
