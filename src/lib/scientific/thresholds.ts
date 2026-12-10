import type { SeverityLevel } from "@/config/theme";
import type { OfficialAlert } from "@/types/space-weather";

/**
 * Normalizes NOAA/NASA timestamps into clean ISO-8601 UTC strings.
 */
export function normalizeUtcTimestamp(raw: string | null | undefined): string {
  if (!raw) return new Date().toISOString();
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(trimmed)) {
    return trimmed.replace(" ", "T") + (trimmed.endsWith("Z") ? "" : "Z");
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
    return `${trimmed}Z`;
  }
  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toISOString();
  }
  return trimmed;
}

/**
 * Instantaneous L1 solar-wind coupling proxy (addresses 3-hour Kp reporting lag).
 * Returns a normalized coupling score based on solar wind speed (km/s) and southward IMF Bz (nT).
 */
export function computeL1CouplingIndex(
  speedKmS: number | null,
  bzNT: number | null
): { score: number; activeShockOnset: boolean; label: string } {
  if (speedKmS === null || bzNT === null) {
    return { score: 0, activeShockOnset: false, label: "L1 coupling unavailable" };
  }
  const southward = Math.max(0, -bzNT);
  const score = Number(((speedKmS / 400) * southward).toFixed(2));
  if (score >= 18) {
    return {
      score,
      activeShockOnset: true,
      label: `Strong L1 Coupling Onset (${speedKmS.toFixed(0)} km/s, Bz ${bzNT.toFixed(1)} nT)`,
    };
  }
  if (score >= 10) {
    return {
      score,
      activeShockOnset: true,
      label: `Elevated L1 Coupling (${speedKmS.toFixed(0)} km/s, Bz ${bzNT.toFixed(1)} nT)`,
    };
  }
  return {
    score,
    activeShockOnset: false,
    label: `Low L1 Coupling (score ${score})`,
  };
}

/**
 * Maps planetary Kp index to NOAA G-Scale classification.
 */
export function classifyKpIndex(kp: number): {
  classification: string;
  noaaScale: string;
  severity: SeverityLevel;
} {
  if (kp >= 9) return { classification: "Extreme Geomagnetic Storm", noaaScale: "G5", severity: "critical" };
  if (kp >= 8) return { classification: "Severe Geomagnetic Storm", noaaScale: "G4", severity: "critical" };
  if (kp >= 7) return { classification: "Strong Geomagnetic Storm", noaaScale: "G3", severity: "high" };
  if (kp >= 6) return { classification: "Moderate Geomagnetic Storm", noaaScale: "G2", severity: "moderate" };
  if (kp >= 5) return { classification: "Minor Geomagnetic Storm", noaaScale: "G1", severity: "elevated" };
  if (kp >= 4) return { classification: "Active Geomagnetic Conditions", noaaScale: "G0 (Active)", severity: "elevated" };
  if (kp >= 3) return { classification: "Unsettled Geomagnetic Field", noaaScale: "G0", severity: "quiet" };
  return { classification: "Quiet Geomagnetic Field", noaaScale: "G0", severity: "quiet" };
}

/**
 * Converts GOES 0.1-0.8 nm X-ray flux (W/m^2) into standard A/B/C/M/X flare class.
 */
export function classifyXrayFlux(fluxWm2: number | null): {
  flareClass: string;
  letter: "A" | "B" | "C" | "M" | "X" | "Unknown";
  rScale: string;
  severity: SeverityLevel;
} {
  if (fluxWm2 === null || !Number.isFinite(fluxWm2) || fluxWm2 <= 0) {
    return { flareClass: "N/A", letter: "Unknown", rScale: "R0", severity: "unavailable" };
  }
  if (fluxWm2 >= 2e-3) {
    return { flareClass: `X${(fluxWm2 / 1e-4).toFixed(1)}`, letter: "X", rScale: "R5", severity: "critical" };
  }
  if (fluxWm2 >= 1e-3) {
    return { flareClass: `X${(fluxWm2 / 1e-4).toFixed(1)}`, letter: "X", rScale: "R4", severity: "critical" };
  }
  if (fluxWm2 >= 1e-4) {
    return { flareClass: `X${(fluxWm2 / 1e-4).toFixed(1)}`, letter: "X", rScale: "R3", severity: "high" };
  }
  if (fluxWm2 >= 5e-5) {
    return { flareClass: `M${(fluxWm2 / 1e-5).toFixed(1)}`, letter: "M", rScale: "R2", severity: "moderate" };
  }
  if (fluxWm2 >= 1e-5) {
    return { flareClass: `M${(fluxWm2 / 1e-5).toFixed(1)}`, letter: "M", rScale: "R1", severity: "elevated" };
  }
  if (fluxWm2 >= 1e-6) {
    return { flareClass: `C${(fluxWm2 / 1e-6).toFixed(1)}`, letter: "C", rScale: "R0", severity: "quiet" };
  }
  if (fluxWm2 >= 1e-7) {
    return { flareClass: `B${(fluxWm2 / 1e-7).toFixed(1)}`, letter: "B", rScale: "R0", severity: "quiet" };
  }
  return { flareClass: `A${(fluxWm2 / 1e-8).toFixed(1)}`, letter: "A", rScale: "R0", severity: "quiet" };
}

/**
 * Classifies NOAA >=10 MeV proton flux (pfu) into S-scale.
 */
export function classifyProtonFlux(pfu10MeV: number | null): {
  sScale: string;
  label: string;
  severity: SeverityLevel;
} {
  if (pfu10MeV === null || !Number.isFinite(pfu10MeV)) {
    return { sScale: "N/A", label: "Unavailable", severity: "unavailable" };
  }
  if (pfu10MeV >= 100000) return { sScale: "S5", label: "Extreme Solar Radiation Storm", severity: "critical" };
  if (pfu10MeV >= 10000) return { sScale: "S4", label: "Severe Solar Radiation Storm", severity: "critical" };
  if (pfu10MeV >= 1000) return { sScale: "S3", label: "Strong Solar Radiation Storm", severity: "high" };
  if (pfu10MeV >= 100) return { sScale: "S2", label: "Moderate Solar Radiation Storm", severity: "moderate" };
  if (pfu10MeV >= 10) return { sScale: "S1", label: "Minor Solar Radiation Storm", severity: "elevated" };
  return { sScale: "S0", label: "Background Proton Flux", severity: "quiet" };
}

/**
 * Extracts structured metadata strictly from official NOAA SWPC Message Code and headline
 * so historical footnotes in message bodies cannot cause false severity escalation.
 */
export function parseOfficialAlert(
  raw: { product_id: string; issue_datetime: string; message: string },
  index: number
): OfficialAlert {
  const msg = raw.message ?? "";
  const codeMatch = msg.match(/Space Weather Message Code:\s*([A-Z0-9]+)/i);
  const code = (codeMatch?.[1] ?? raw.product_id ?? "NOAA").toUpperCase();

  const lines = msg
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const headlineLine =
    lines.find((l) =>
      /^(ALERT|WARNING|WATCH|SUMMARY|CONTINUED ALERT|EXTENDED WARNING|CANCEL)/i.test(l)
    ) ??
    lines.find((l) => !/^(Space Weather|Serial Number|Issue Time)/i.test(l)) ??
    `NOAA SWPC Product ${raw.product_id}`;

  const headerSignal = `${code} ${headlineLine}`.toUpperCase();

  let category: OfficialAlert["category"] = "Other";
  if (/WARK|ALTK|WATA|K-INDEX|GEOMAGNETIC/i.test(headerSignal)) {
    category = "Geomagnetic";
  } else if (/EF3|ELECTRON/i.test(headerSignal)) {
    category = "Electron Flux";
  } else if (/ALTPX|WARPX|PROTON|RADIATION/i.test(headerSignal)) {
    category = "Solar Radiation";
  } else if (/ALTX|SUMX|RADIO|TYPE II|TYPE IV|X-RAY/i.test(headerSignal)) {
    category = "Radio Blackout";
  } else if (/FLARE|SUMXM/i.test(headerSignal)) {
    category = "Solar Flare";
  } else if (/^SUM|SUMMARY/i.test(headerSignal)) {
    category = "Summary";
  }

  let severity: SeverityLevel = "elevated";
  if (/^CAN|CANCEL/i.test(headerSignal) || /^SUM|SUMMARY/i.test(headerSignal)) {
    severity = "quiet";
  } else if (/ALTK0[89]|WARK0[89]|WATA50|G[45]|S[45]|R[45]|K-INDEX OF [89]/i.test(headerSignal)) {
    severity = "critical";
  } else if (/ALTK07|WARK07|G3|S3|R3|K-INDEX OF 7|EXTENDED WARNING/i.test(headerSignal)) {
    severity = "high";
  } else if (/ALTK06|WARK06|G2|S2|R2|ALTEF3|K-INDEX OF 6/i.test(headerSignal)) {
    severity = "moderate";
  } else if (/ALTK0[45]|WARK0[45]|WATCH|WARNING|G1|S1|R1/i.test(headerSignal)) {
    severity = "elevated";
  }

  const issueIso = normalizeUtcTimestamp(raw.issue_datetime);
  const stableId = `${raw.product_id}-${issueIso.replace(/[^0-9]/g, "").slice(0, 14)}-${index}`;

  return {
    id: stableId,
    productId: raw.product_id,
    issueDatetime: issueIso,
    message: msg,
    title: headlineLine,
    code,
    category,
    severity,
    sourceUrl: "https://services.swpc.noaa.gov/products/alerts.json",
  };
}

export function severityRank(level: SeverityLevel): number {
  switch (level) {
    case "critical":
      return 5;
    case "high":
      return 4;
    case "moderate":
      return 3;
    case "elevated":
      return 2;
    case "quiet":
      return 1;
    default:
      return 0;
  }
}

export function maxSeverity(levels: SeverityLevel[]): SeverityLevel {
  let best: SeverityLevel = "quiet";
  let bestScore = 0;
  for (const l of levels) {
    const score = severityRank(l);
    if (score > bestScore) {
      bestScore = score;
      best = l;
    }
  }
  return bestScore === 0 ? "unavailable" : best;
}
