import { GoogleGenAI } from "@google/genai";
import { withServerCache } from "@/lib/caching/memory-cache";
import { aiStructuredResponseSchema } from "@/lib/validation/ai-schemas";
import type { AIAnalysisOutput, SpaceWeatherSnapshot } from "@/types/space-weather";

const DEFAULT_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
const FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
];

export function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? "Gemini request failed");
  if (raw.includes("503") || raw.toLowerCase().includes("high demand") || raw.toLowerCase().includes("unavailable")) {
    return "Gemini model is temporarily experiencing high demand (HTTP 503). Deterministic Scientific Rules Engine telemetry remains 100% live.";
  }
  if (raw.includes("429") || raw.toLowerCase().includes("quota") || raw.toLowerCase().includes("resource_exhausted")) {
    return "Gemini API rate limit temporarily reached (HTTP 429). Deterministic Scientific Rules Engine telemetry remains 100% live.";
  }
  if (raw.includes("404") || raw.toLowerCase().includes("not found")) {
    return "Configured Gemini model identifier unavailable. Deterministic fallback active.";
  }
  if (raw.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as { error?: { message?: string; code?: number } };
      if (parsed.error?.message) {
        return `${parsed.error.message}${parsed.error.code ? ` (HTTP ${parsed.error.code})` : ""}`;
      }
    } catch {
      // ignore JSON parse errors
    }
  }
  return raw.length > 160 ? `${raw.slice(0, 157)}...` : raw;
}

async function generateWithModelCascade(
  ai: GoogleGenAI,
  params: {
    contents: string;
    systemInstruction: string;
    responseMimeType?: string;
    temperature: number;
  }
): Promise<{ text: string; modelUsed: string }> {
  const candidates = Array.from(new Set([DEFAULT_MODEL, ...FALLBACK_MODELS]));
  let lastErr: unknown = null;

  for (const candidate of candidates) {
    try {
      const response = await ai.models.generateContent({
        model: candidate,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          ...(params.responseMimeType ? { responseMimeType: params.responseMimeType } : {}),
          temperature: params.temperature,
        },
      });
      const text = response.text?.trim() ?? "";
      if (text) {
        return { text, modelUsed: candidate };
      }
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error("All Gemini models failed");
}

const UNGROUNDED_OUTAGE_PATTERNS: Array<[RegExp, string]> = [
  [/\b(confirmed|widespread|total|complete)\s+(power\s+grid|grid)\s+(collapse|blackout|failure|outage)\b/gi, "potential geomagnetically induced current (GIC) stress (not a confirmed grid outage)"],
  [/\b(gps|gnss|navigation)\s+(is|are)\s+(completely\s+)?(down|offline|destroyed|unusable)\b/gi, "potential ionospheric scintillation or positioning uncertainty (not a confirmed system outage)"],
  [/\b(satellites?|spacecraft)\s+(have\s+)?(failed|crashed|been\s+destroyed)\b/gi, "potential orbital charging or drag stress (not a confirmed satellite failure)"],
  [/\b(catastrophic\s+apocalypse|worldwide\s+collapse|guaranteed\s+blackout)\b/gi, "elevated space-weather risk requiring routine monitoring"],
];

const OFFICIAL_URL_ALLOWLIST = [
  "services.swpc.noaa.gov",
  "www.swpc.noaa.gov",
  "api.nasa.gov",
  "kauai.ccmc.gsfc.nasa.gov",
  "www.isro.gov.in",
  "pradan.issdc.gov.in",
  "nominatim.openstreetmap.org",
];

/**
 * Post-LLM Scientific Safety Guard: strips unverified third-party URLs and
 * softens ungrounded outage/alarmist claims so AI never overstates telemetry.
 */
export function enforceScientificSafetyGuard(text: string): string {
  let safe = text;
  for (const [pattern, replacement] of UNGROUNDED_OUTAGE_PATTERNS) {
    safe = safe.replace(pattern, replacement);
  }
  safe = safe.replace(/https?:\/\/[^\s)"'<>]+/gi, (url) => {
    try {
      const host = new URL(url).hostname.toLowerCase();
      return OFFICIAL_URL_ALLOWLIST.some((allowed) => host === allowed || host.endsWith(`.${allowed}`))
        ? url
        : "[unverified-url-removed]";
    } catch {
      return "[unverified-url-removed]";
    }
  });
  return safe;
}

const SYSTEM_RULES = `You are SOLAR SENTINEL's Scientific Evidence Translator.
STRICT SCIENTIFIC INTEGRITY RULES:
1. Ground every statement ONLY in the provided JSON telemetry, timestamps, official alerts, and deterministic Scientific Impact Rules Engine outputs.
2. NEVER invent observations, Kp values, flare classes, CME arrival times, official warnings, or source URLs.
3. ALWAYS distinguish observed data, official forecasts (e.g. Kp forecast / WSA-Enlil), and potential (not confirmed) technological impacts.
4. NEVER treat missing or unavailable data as zero risk; explicitly note unavailable feeds in "limitations".
5. Include UTC timestamps and exact URLs copied verbatim from the provided evidence bundle.
6. Return ONLY valid JSON matching the requested schema.`;

function buildEvidenceBundle(snapshot: SpaceWeatherSnapshot) {
  return {
    snapshotTimestamp: snapshot.generatedAt,
    overallSeverity: snapshot.overallSeverity,
    overallHeadline: snapshot.overallHeadline,
    currentTelemetry: {
      kp: snapshot.current.kp,
      solarWind: snapshot.current.solarWind,
      magField: snapshot.current.magField,
      xrayFlux: snapshot.current.xrayFlux,
      protonFlux10MeV: snapshot.current.protonFlux10MeV,
      noaaScalesToday: snapshot.current.noaaScales,
      drap: snapshot.current.drap,
    },
    deterministicImpacts: snapshot.impacts,
    recentAlerts: snapshot.events.alerts.slice(0, 6).map((a) => ({
      code: a.code,
      title: a.title,
      category: a.category,
      severity: a.severity,
      issuedAt: a.issueDatetime,
      sourceUrl: a.sourceUrl,
    })),
    recentFlares: snapshot.events.flares.slice(0, 5),
    recentCmes: snapshot.events.cmes.slice(0, 4).map((c) => ({
      id: c.id,
      startTime: c.startTime,
      speedKmS: c.speedKmS,
      halfAngleDeg: c.halfAngleDeg,
      sourceLocation: c.sourceLocation,
      link: c.link,
      enlilPredictions: c.enlilPredictions,
    })),
    unavailableSources: snapshot.health
      .filter((h) => h.status !== "ok")
      .map((h) => ({ id: h.id, name: h.name, status: h.status, error: h.error })),
  };
}

export function buildDeterministicAnalysis(
  snapshot: SpaceWeatherSnapshot,
  notice: string
): AIAnalysisOutput {
  const conditions: AIAnalysisOutput["conditions"] = [];

  if (snapshot.current.kp) {
    conditions.push({
      metric: "Planetary Kp Index",
      reading: `Kp ${snapshot.current.kp.kp.toFixed(2)} (${snapshot.current.kp.noaaScale})`,
      interpretation: snapshot.current.kp.classification,
      timestamp: snapshot.current.kp.timestamp,
    });
  }
  if (snapshot.current.solarWind) {
    conditions.push({
      metric: "Solar Wind Speed & Density",
      reading: `${snapshot.current.solarWind.speedKmS?.toFixed(0) ?? "N/A"} km/s · ${snapshot.current.solarWind.densityPerCm3?.toFixed(2) ?? "N/A"} p/cm³`,
      interpretation:
        (snapshot.current.solarWind.speedKmS ?? 0) >= 550
          ? "Elevated high-speed solar wind stream observed at L1."
          : "Nominal ambient solar wind stream observed at L1.",
      timestamp: snapshot.current.solarWind.timestamp,
    });
  }
  if (snapshot.current.magField) {
    const bz = snapshot.current.magField.bz;
    conditions.push({
      metric: "IMF Bt / Bz",
      reading: `Bt ${snapshot.current.magField.bt?.toFixed(1) ?? "N/A"} nT · Bz ${bz?.toFixed(1) ?? "N/A"} nT`,
      interpretation:
        bz !== null && bz <= -7
          ? "Southward Bz coupling favors enhanced energy transfer into Earth's magnetosphere."
          : "IMF orientation is weakly coupled or northward, limiting storm escalation.",
      timestamp: snapshot.current.magField.timestamp,
    });
  }
  if (snapshot.current.xrayFlux) {
    conditions.push({
      metric: "GOES 0.1–0.8 nm X-Ray Flux",
      reading: `${snapshot.current.xrayFlux.flareClass} (${snapshot.current.xrayFlux.fluxLong?.toExponential(2) ?? "N/A"} W/m²)`,
      interpretation: "Real-time GOES solar X-ray background/flare level.",
      timestamp: snapshot.current.xrayFlux.timestamp,
    });
  }

  const evidence: AIAnalysisOutput["evidence"] = snapshot.impacts
    .flatMap((imp) => imp.evidence)
    .slice(0, 8)
    .map((e) => ({
      source: e.source,
      url: e.sourceUrl,
      timestamp: e.timestamp,
      observation: `${e.indicator}: ${e.value}`,
    }));

  const unavailableNames = snapshot.health
    .filter((h) => h.status === "unavailable")
    .map((h) => h.name);

  return {
    summary: `${snapshot.overallHeadline}. All domain assessments below are computed deterministically by Solar Sentinel's Scientific Impact Rules Engine directly from live NOAA/NASA feeds.`,
    conditions,
    impact_assessments: snapshot.impacts.map((imp) => ({
      domain: imp.title,
      level: `${imp.level.toUpperCase()} — ${imp.statusLabel}`,
      explanation: imp.summary,
      uncertainty: imp.limitations,
    })),
    official_alerts: snapshot.events.alerts.slice(0, 5).map((a) => ({
      code: a.code,
      summary: a.title,
      issued_at: a.issueDatetime,
    })),
    evidence,
    confidence: unavailableNames.length > 2 ? "Moderate (partial telemetry missing)" : "High (multi-feed telemetry verified)",
    limitations:
      unavailableNames.length > 0
        ? `Unavailable feeds: ${unavailableNames.join(", ")}. Missing telemetry is never treated as zero risk.`
        : "Planetary indices summarize global conditions and do not guarantee local infrastructure outcomes.",
    recommended_monitoring: snapshot.impacts.slice(0, 4).map((i) => `${i.title}: ${i.whatToMonitor}`),
    generatedAt: new Date().toISOString(),
    modelUsed: "Scientific Impact Rules Engine (Deterministic)",
    groundedOnSnapshotAt: snapshot.generatedAt,
    mode: "deterministic-fallback",
    notice,
  };
}

export async function runStructuredGeminiAnalysis(
  snapshot: SpaceWeatherSnapshot,
  taskInstruction: string
): Promise<AIAnalysisOutput> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return buildDeterministicAnalysis(
      snapshot,
      "GEMINI_API_KEY is not configured in environment variables. Displaying deterministic Rules Engine assessment without fabricated AI text."
    );
  }

  const cacheKey = `gemini-analysis:${DEFAULT_MODEL}:${taskInstruction.slice(0, 80)}`;
  try {
    const cached = await withServerCache(cacheKey, 120_000, async () => {
      const evidence = buildEvidenceBundle(snapshot);
      const prompt = `${taskInstruction}

EVIDENCE BUNDLE (JSON):
${JSON.stringify(evidence)}

Respond strictly with a JSON object matching this shape:
{
  "summary": "string",
  "conditions": [{ "metric": "string", "reading": "string", "interpretation": "string", "timestamp": "ISO-UTC" }],
  "impact_assessments": [{ "domain": "string", "level": "string", "explanation": "string", "uncertainty": "string" }],
  "official_alerts": [{ "code": "string", "summary": "string", "issued_at": "ISO-UTC" }],
  "evidence": [{ "source": "string", "url": "string", "timestamp": "ISO-UTC", "observation": "string" }],
  "confidence": "string",
  "limitations": "string",
  "recommended_monitoring": ["string"]
}`;

      const ai = new GoogleGenAI({ apiKey });
      const { text: rawText, modelUsed: usedModel } = await generateWithModelCascade(ai, {
        contents: prompt,
        systemInstruction: SYSTEM_RULES,
        responseMimeType: "application/json",
        temperature: 0.2,
      });

      const parsedJson = JSON.parse(rawText);
      const validated = aiStructuredResponseSchema.parse(parsedJson);

      return {
        ...validated,
        summary: enforceScientificSafetyGuard(validated.summary),
        impact_assessments: validated.impact_assessments.map((item) => ({
          ...item,
          explanation: enforceScientificSafetyGuard(item.explanation),
        })),
        generatedAt: new Date().toISOString(),
        modelUsed: usedModel,
        groundedOnSnapshotAt: snapshot.generatedAt,
        mode: "gemini" as const,
      };
    });

    return cached.data;
  } catch (err) {
    const msg = formatGeminiError(err);
    return buildDeterministicAnalysis(
      snapshot,
      `${msg} Showing verified deterministic Scientific Rules Engine output.`
    );
  }
}

export async function runCopilotQuery(
  snapshot: SpaceWeatherSnapshot,
  question: string,
  history: Array<{ role: "user" | "assistant"; content: string }> = []
): Promise<{
  answer: string;
  citations: Array<{ source: string; timestamp: string; value: string; url: string }>;
  mode: "gemini" | "deterministic-fallback";
  modelUsed: string;
  notice?: string;
}> {
  const citations = snapshot.impacts
    .flatMap((i) => i.evidence)
    .slice(0, 6)
    .map((e) => ({
      source: e.source,
      timestamp: e.timestamp,
      value: `${e.indicator}: ${e.value}`,
      url: e.sourceUrl,
    }));

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const lower = question.toLowerCase();
    const matchedDomain = snapshot.impacts.find(
      (i) =>
        lower.includes(i.domain) ||
        lower.includes(i.title.toLowerCase().split(" ")[0])
    );

    const deterministicAnswer = matchedDomain
      ? `Based on current live NOAA telemetry (${snapshot.generatedAt}): **${matchedDomain.title}** is at **${matchedDomain.statusLabel}** (${matchedDomain.level.toUpperCase()}). ${matchedDomain.summary} Limitation: ${matchedDomain.limitations}`
      : `Live Space-Weather Summary (${snapshot.generatedAt}): ${snapshot.overallHeadline}. Currently ${snapshot.events.alerts.length} recent NOAA alert products and ${snapshot.events.flares.length} GOES flare records are indexed. Key monitoring focus: ${(snapshot.impacts[0]?.whatToMonitor ?? "Planetary Kp & IMF Bz").replace(/\.+$/, "")}.`;

    return {
      answer: deterministicAnswer,
      citations,
      mode: "deterministic-fallback",
      modelUsed: "Scientific Impact Rules Engine (Deterministic)",
      notice:
        "GEMINI_API_KEY is not set. Copilot answered using deterministic live telemetry lookup without generative LLM synthesis.",
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const evidence = buildEvidenceBundle(snapshot);
    const historyText = history
      .slice(-6)
      .map((h) => `${h.role.toUpperCase()}: ${h.content}`)
      .join("\n");

    const prompt = `Conversation History:
${historyText || "(none)"}

User Question: ${question}

Live Evidence Bundle:
${JSON.stringify(evidence)}

Answer clearly in 2-4 crisp paragraphs with exact UTC timestamps, units, and explicit uncertainty. Do not invent measurements or URLs.`;

    const { text, modelUsed } = await generateWithModelCascade(ai, {
      contents: prompt,
      systemInstruction:
        "You are Solar Sentinel's Copilot. Ground every factual claim strictly in the provided live NOAA/NASA evidence bundle. Distinguish observations from forecasts and potential impacts from confirmed outages.",
      temperature: 0.25,
    });

    return {
      answer: enforceScientificSafetyGuard(text || "No response generated."),
      citations,
      mode: "gemini",
      modelUsed,
    };
  } catch (err) {
    const msg = formatGeminiError(err);
    return {
      answer: `Live telemetry summary (${snapshot.generatedAt}): ${snapshot.overallHeadline}. (${msg})`,
      citations,
      mode: "deterministic-fallback",
      modelUsed: "Scientific Impact Rules Engine (Deterministic)",
      notice: msg,
    };
  }
}
