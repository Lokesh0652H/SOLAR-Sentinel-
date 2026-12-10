import assert from "node:assert/strict";
import test from "node:test";
import { latLonToVector3, vector3ToLatLon } from "../src/components/earth/earth-shaders";
import { enforceScientificSafetyGuard, formatGeminiError } from "../src/lib/ai/gemini-service";
import { checkRateLimit } from "../src/lib/caching/rate-limit";
import {
  decodeCompactReportToken,
  encodeCompactReportToken,
} from "../src/lib/database/report-store";
import { ADITYA_L1_PAYLOADS, ISRO_ADITYA_L1_META } from "../src/lib/isro/aditya-l1";
import { fetchDrapSnapshot, fetchKpObserved } from "../src/lib/noaa/noaa-client";
import { evaluateDomainImpacts } from "../src/lib/risk-engine/impact-engine";
import { GLOBE_GEO_LABELS } from "../src/lib/scientific/geo-labels";
import { CERTIFIED_COURSES_AND_RESOURCES, QUIZ, TOPICS } from "../src/lib/scientific/learning-content";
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

test("enforceScientificSafetyGuard softens ungrounded outage overclaims", () => {
  const s1 = enforceScientificSafetyGuard("Confirmed power grid blackout reported across North America.");
  assert.equal(s1.includes("not a confirmed grid outage"), true);

  const s2 = enforceScientificSafetyGuard("GPS is completely down and satellites have failed globally.");
  assert.equal(s2.includes("not a confirmed system outage"), true);
  assert.equal(s2.includes("not a confirmed satellite failure"), true);

  const s3 = enforceScientificSafetyGuard("Guaranteed blackout and catastrophic apocalypse imminent.");
  assert.equal(s3.includes("catastrophic apocalypse"), false);
});

test("enforceScientificSafetyGuard strips unverified URLs while preserving official NOAA/NASA/ISRO links", () => {
  const mixed =
    "See https://services.swpc.noaa.gov/products/alerts.json and https://api.nasa.gov/DONKI/CME and https://pradan.issdc.gov.in/al1 vs https://evil-phishing.example.com/fake";
  const guarded = enforceScientificSafetyGuard(mixed);
  assert.equal(guarded.includes("https://services.swpc.noaa.gov/products/alerts.json"), true);
  assert.equal(guarded.includes("https://api.nasa.gov/DONKI/CME"), true);
  assert.equal(guarded.includes("https://pradan.issdc.gov.in/al1"), true);
  assert.equal(guarded.includes("evil-phishing.example.com"), false);
  assert.equal(guarded.includes("[unverified-url-removed]"), true);
});

test("formatGeminiError sanitizes 503/429/404 and raw JSON errors cleanly", () => {
  const e503 = formatGeminiError(
    new Error('{"error":{"code":503,"message":"This model is currently experiencing high demand."}}')
  );
  assert.equal(e503.includes('{"error"'), false);
  assert.equal(e503.includes("HTTP 503"), true);

  const e429 = formatGeminiError(new Error("RESOURCE_EXHAUSTED (429)"));
  assert.equal(e429.includes("HTTP 429"), true);

  const e404 = formatGeminiError(new Error("Model not found (404)"));
  assert.equal(e404.includes("unavailable"), true);

  const eJson = formatGeminiError(new Error('{"error":{"code":500,"message":"Internal backend retry"}}'));
  assert.equal(eJson, "Internal backend retry (HTTP 500)");
});

test("checkRateLimit enforces sliding-window IP quotas with Retry-After", () => {
  const reqA = new Request("https://solar-sentinel.local/api/ai/analyze", {
    headers: { "x-forwarded-for": "198.51.100.10" },
  });
  const reqB = new Request("https://solar-sentinel.local/api/ai/analyze", {
    headers: { "x-forwarded-for": "198.51.100.20" },
  });

  const r1 = checkRateLimit(reqA, "unit-test-scope", 2, 60_000);
  const r2 = checkRateLimit(reqA, "unit-test-scope", 2, 60_000);
  const r3 = checkRateLimit(reqA, "unit-test-scope", 2, 60_000);
  const rOther = checkRateLimit(reqB, "unit-test-scope", 2, 60_000);

  assert.equal(r1.allowed, true);
  assert.equal(r1.remaining, 1);
  assert.equal(r2.allowed, true);
  assert.equal(r2.remaining, 0);
  assert.equal(r3.allowed, false);
  assert.equal(r3.retryAfterSeconds > 0, true);
  assert.equal(rOther.allowed, true);
});

test("evaluateDomainImpacts elevates all relevant domains during severe G4/R3/S2 storm", () => {
  const impacts = evaluateDomainImpacts({
    kp: {
      timestamp: "2026-12-10T10:00:00Z",
      kp: 8.0,
      aRunning: 120,
      stationCount: 8,
      noaaScale: "G4",
      classification: "Severe Geomagnetic Storm",
    },
    kpForecast: [],
    solarWind: {
      timestamp: "2026-12-10T10:00:00Z",
      speedKmS: 820,
      densityPerCm3: 24,
      temperatureK: 450000,
      source: "DSCOVR",
      active: true,
    },
    magField: {
      timestamp: "2026-12-10T10:00:00Z",
      bt: 28,
      bz: -22,
      bx: 4,
      by: 6,
      source: "DSCOVR",
      active: true,
    },
    xrayFlux: {
      timestamp: "2026-12-10T10:00:00Z",
      fluxLong: 1.4e-4,
      fluxShort: 3e-5,
      flareClass: "X1.4",
      satellite: 18,
    },
    proton10MeV: {
      timestamp: "2026-12-10T10:00:00Z",
      energy: ">=10 MeV",
      flux: 180,
      satellite: 18,
    },
    drap: null,
    aurora: null,
    alerts: [],
  });

  assert.equal(impacts.length, 6);
  const byDomain = Object.fromEntries(impacts.map((i) => [i.domain, i]));
  assert.equal(["high", "severe", "critical"].includes(byDomain.gps.level), true);
  assert.equal(byDomain.power.level, "critical");
  assert.equal(["high", "severe", "critical"].includes(byDomain.radio.level), true);
  assert.equal(["high", "severe", "critical"].includes(byDomain.satellites.level), true);
  assert.equal(["elevated", "moderate", "high", "severe", "critical"].includes(byDomain.aurora.level), true);
});

test("parseOfficialAlert classifies WARK, ALTK, ALTPX, and CAN codes accurately", () => {
  const wark = parseOfficialAlert(
    {
      product_id: "WARK05",
      issue_datetime: "2026-12-10 08:00:00",
      message: "Space Weather Message Code: WARK05\nWARNING: Geomagnetic K-index of 5 expected",
    },
    0
  );
  assert.equal(wark.category, "Geomagnetic");
  assert.equal(wark.severity, "elevated");

  const altk6 = parseOfficialAlert(
    {
      product_id: "ALTK06",
      issue_datetime: "2026-12-10 08:00:00",
      message: "Space Weather Message Code: ALTK06\nALERT: Geomagnetic K-index of 6",
    },
    1
  );
  assert.equal(altk6.severity, "moderate");

  const altpx = parseOfficialAlert(
    {
      product_id: "ALTPX2",
      issue_datetime: "2026-12-10 08:00:00",
      message: "Space Weather Message Code: ALTPX2\nALERT: Proton Event 10MeV Integral Flux exceeded 100pfu",
    },
    2
  );
  assert.equal(altpx.category, "Solar Radiation");

  const can = parseOfficialAlert(
    {
      product_id: "CAN",
      issue_datetime: "2026-12-10 08:00:00",
      message: "Space Weather Message Code: CAN\nCANCEL WARNING: Geomagnetic K-index of 5",
    },
    3
  );
  assert.equal(can.severity, "quiet");
});

test("ISRO Aditya-L1 specification documents all 7 payloads and authenticated portal disclosure", () => {
  assert.equal(ADITYA_L1_PAYLOADS.length, 7);
  assert.equal(ISRO_ADITYA_L1_META.mission, "Aditya-L1");
  assert.equal(ISRO_ADITYA_L1_META.dataPortal.startsWith("https://pradan.issdc.gov.in"), true);
});

test("decodeCompactReportToken safely returns null for corrupted or tampered tokens", () => {
  assert.equal(decodeCompactReportToken("not-a-valid-token"), null);
  assert.equal(decodeCompactReportToken(""), null);
});

test("latLonToVector3 and vector3ToLatLon preserve geographic coordinates across round-trip", () => {
  const bengaluru = latLonToVector3(12.97, 77.59, 1);
  const roundTrip = vector3ToLatLon(bengaluru);
  assert.ok(Math.abs(roundTrip.lat - 12.97) < 0.05);
  assert.ok(Math.abs(roundTrip.lon - 77.59) < 0.05);
});

test("GLOBE_GEO_LABELS entries have valid WGS84 latitude and longitude bounds", () => {
  assert.ok(GLOBE_GEO_LABELS.length >= 20);
  for (const label of GLOBE_GEO_LABELS) {
    assert.ok(label.lat >= -90 && label.lat <= 90, `Invalid lat for ${label.name}`);
    assert.ok(label.lon >= -180 && label.lon <= 180, `Invalid lon for ${label.name}`);
    assert.ok(label.name.length > 0);
  }
});

test("Space-Weather Academy curriculum, courses, and quiz entries pass integrity checks", () => {
  assert.equal(TOPICS.length, 6);
  assert.ok(CERTIFIED_COURSES_AND_RESOURCES.length >= 8);
  assert.equal(QUIZ.length, 5);
  for (const course of CERTIFIED_COURSES_AND_RESOURCES) {
    assert.equal(course.url.startsWith("https://"), true);
  }
  for (const q of QUIZ) {
    assert.ok(q.answer >= 0 && q.answer < q.options.length);
  }
});

test("computeL1CouplingIndex returns zero coupling for northward (+Bz) or missing inputs", () => {
  const northward = computeL1CouplingIndex(650, 8);
  assert.equal(northward.score, 0);
  assert.equal(northward.activeShockOnset, false);

  const missing = computeL1CouplingIndex(null, -12);
  assert.equal(missing.score, 0);
  assert.equal(missing.activeShockOnset, false);
});
