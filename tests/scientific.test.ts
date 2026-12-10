import assert from "node:assert/strict";
import test from "node:test";
import {
  decodeCompactReportToken,
  encodeCompactReportToken,
} from "../src/lib/database/report-store";
import { fetchDrapSnapshot, fetchKpObserved } from "../src/lib/noaa/noaa-client";
import { evaluateDomainImpacts } from "../src/lib/risk-engine/impact-engine";
import {
  classifyKpIndex,
  classifyProtonFlux,
  classifyXrayFlux,
  computeL1CouplingIndex,
  normalizeUtcTimestamp,
  parseOfficialAlert,
} from "../src/lib/scientific/thresholds";
import { aiStructuredResponseSchema } from "../src/lib/validation/ai-schemas";

test("classifyKpIndex maps official NOAA G-scales accurately", () => {
  assert.equal(classifyKpIndex(1.33).noaaScale, "G0");
  assert.equal(classifyKpIndex(5.0).noaaScale, "G1");
  assert.equal(classifyKpIndex(6.33).noaaScale, "G2");
  assert.equal(classifyKpIndex(7.0).noaaScale, "G3");
  assert.equal(classifyKpIndex(8.0).noaaScale, "G4");
  assert.equal(classifyKpIndex(9.0).noaaScale, "G5");
});

test("classifyXrayFlux classifies GOES long-channel fluxes", () => {
  assert.equal(classifyXrayFlux(null).severity, "unavailable");
  assert.equal(classifyXrayFlux(2.4e-7).letter, "B");
  assert.equal(classifyXrayFlux(3.1e-6).flareClass, "C3.1");
  assert.equal(classifyXrayFlux(2.5e-5).rScale, "R1");
  assert.equal(classifyXrayFlux(1.5e-4).rScale, "R3");
});

test("classifyProtonFlux maps S-scale thresholds", () => {
  assert.equal(classifyProtonFlux(0.2).sScale, "S0");
  assert.equal(classifyProtonFlux(15).sScale, "S1");
  assert.equal(classifyProtonFlux(1200).sScale, "S3");
});

test("normalizeUtcTimestamp standardizes NOAA datetime strings", () => {
  assert.equal(normalizeUtcTimestamp("2026-12-09 05:08:31.180"), "2026-12-09T05:08:31.180Z");
  assert.equal(normalizeUtcTimestamp("2026-12-10T07:02:00"), "2026-12-10T07:02:00Z");
});

test("parseOfficialAlert ignores historical footnotes in body text", () => {
  const alert = parseOfficialAlert(
    {
      product_id: "WARK04",
      issue_datetime: "2026-12-09 05:08:31.180",
      message:
        "Space Weather Message Code: WARK04\r\nWARNING: Geomagnetic K-index of 4 expected\r\nNote: Past G4 storms occurred in 2024.",
    },
    0
  );
  assert.equal(alert.code, "WARK04");
  assert.equal(alert.category, "Geomagnetic");
  assert.equal(alert.severity, "elevated");
});

test("computeL1CouplingIndex detects active CME shock onset despite 3h Kp lag", () => {
  const coupling = computeL1CouplingIndex(720, -15);
  assert.equal(coupling.activeShockOnset, true);
  assert.ok(coupling.score >= 22);

  const impacts = evaluateDomainImpacts({
    kp: {
      timestamp: "2026-12-10T03:00:00Z",
      kp: 2.0,
      aRunning: 7,
      stationCount: 8,
      classification: "Quiet Geomagnetic Field",
      noaaScale: "G0",
    },
    kpForecast: [],
    solarWind: {
      timestamp: "2026-12-10T07:10:00Z",
      speedKmS: 720,
      densityPerCm3: 18,
      temperatureK: 250000,
      source: "DSCOVR",
      active: true,
    },
    magField: {
      timestamp: "2026-12-10T07:10:00Z",
      bt: 20,
      bx: 2,
      by: -3,
      bz: -15,
      source: "DSCOVR",
      active: true,
    },
    xrayFlux: null,
    proton10MeV: null,
    drap: null,
    aurora: null,
    alerts: [],
  });

  const gps = impacts.find((i) => i.domain === "gps");
  const power = impacts.find((i) => i.domain === "power");
  assert.equal(gps?.level, "high");
  assert.equal(power?.level, "high");
});

test("evaluateDomainImpacts never treats missing data as zero risk", () => {
  const impacts = evaluateDomainImpacts({
    kp: null,
    kpForecast: [],
    solarWind: null,
    magField: null,
    xrayFlux: null,
    proton10MeV: null,
    drap: null,
    aurora: null,
    alerts: [],
  });
  assert.equal(impacts.length, 6);
  for (const item of impacts) {
    assert.equal(item.level, "unavailable");
  }
});

test("aiStructuredResponseSchema validates expected AI JSON payload", () => {
  const valid = aiStructuredResponseSchema.safeParse({
    summary: "Observed Kp is 2.0 with quiet geomagnetic conditions.",
    conditions: [],
    impact_assessments: [],
    official_alerts: [],
    evidence: [],
    confidence: "High",
    limitations: "Planetary indices summarize global disturbance.",
    recommended_monitoring: ["IMF Bz"],
  });
  assert.equal(valid.success, true);
});

test("NOAA clients parse mocked Kp JSON and D-RAP lat/lon grid accurately", async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("noaa-planetary-k-index.json")) {
        return new Response(
          JSON.stringify([{ time_tag: "2026-12-10T06:00:00", Kp: 3.67, a_running: 18, station_count: 8 }]),
          { status: 200 }
        );
      }
      if (url.includes("drap_global_frequencies.txt")) {
        return new Response(
          [
            "# Product Valid At : 2026-12-10 07:15 UTC",
            "    -100  -50   0   50   100",
            "--------------------------------",
            " 20 |  0.0  0.0  12.5  18.2  0.0",
            " -20 |  0.0  0.0  0.0   0.0   0.0",
          ].join("\n"),
          { status: 200 }
        );
      }
      return new Response("[]", { status: 200 });
    }) as typeof fetch;

    const kp = await fetchKpObserved();
    assert.equal(kp.health.status, "ok");
    assert.equal(kp.data[0]?.kp, 3.67);

    const drap = await fetchDrapSnapshot();
    assert.equal(drap.health.status, "ok");
    assert.equal(drap.data?.maxFrequencyMHz, 18.2);
    assert.equal(drap.data?.peakLatitude, 20);
    assert.equal(drap.data?.peakLongitude, 50);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("encodeCompactReportToken & decodeCompactReportToken survive serverless cold starts", () => {
  const token = encodeCompactReportToken({
    id: "RPT-TEST1234",
    title: "Test Briefing",
    createdAt: "2026-12-10T09:00:00Z",
    snapshotTimestamp: "2026-12-10T09:00:00Z",
    overallSeverity: "elevated",
    summary: "Elevated solar wind observed.",
    snapshot: {
      generatedAt: "2026-12-10T09:00:00Z",
      overallSeverity: "elevated",
      overallHeadline: "Elevated solar wind observed.",
      current: {
        kp: null,
        solarWind: null,
        magField: null,
        xrayFlux: null,
        protonFlux10MeV: null,
        noaaScales: null,
        drap: null,
      },
      series: {
        kpObserved: [],
        kpForecast: [],
        solarWind: [],
        magField: [],
        xrayFlux: [],
        protons: [],
        enlil: [],
      },
      events: { flares: [], cmes: [], alerts: [] },
      aurora: null,
      noaaScaleForecast: [],
      impacts: [],
      health: [],
    },
    aiAnalysis: null,
  });

  const decoded = decodeCompactReportToken(token);
  assert.equal(decoded?.id, "RPT-TEST1234");
  assert.equal(decoded?.title, "Test Briefing");
  assert.equal(decoded?.overallSeverity, "elevated");
});
