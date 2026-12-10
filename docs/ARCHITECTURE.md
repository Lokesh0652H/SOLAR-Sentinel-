# SOLAR SENTINEL — Architecture Overview

## Layered Evidence-Grounded Pipeline
1. **Live Ingestion Layer (`src/lib/noaa/noaa-client.ts`, `src/lib/nasa/donki-client.ts`)**:
   - Fetches official JSON & text feeds with explicit 9–12s timeouts, schema normalization, UTC ISO-8601 timestamp formatting, and deduplicated server memory caching (`src/lib/caching/memory-cache.ts`).
   - Preserves stale cache fallbacks when transient upstream errors occur and emits per-endpoint `DataSourceHealth` records.
2. **Deterministic Scientific Rules Engine (`src/lib/risk-engine/impact-engine.ts`)**:
   - Evaluates observed Kp, forecast Kp, RTSW wind speed & density, IMF Bz/Bt, GOES X-ray flux, GOES ≥10 MeV protons, NOAA D-RAP absorption, OVATION aurora, and official alerts across 6 independent impact domains (`gps`, `satellites`, `radio`, `aviation`, `power`, `aurora`).
   - Never delegates risk scoring to an LLM and never treats unavailable telemetry as zero risk.
3. **Server-Side Gemini AI Layer (`src/lib/ai/gemini-service.ts`, `src/lib/validation/ai-schemas.ts`)**:
   - Uses `@google/genai` server-side only (key never exposed to client).
   - Validates structured JSON output with Zod (`aiStructuredResponseSchema`).
   - Falls back transparently to deterministic Rules Engine explanations when `GEMINI_API_KEY` is unconfigured or unavailable.
4. **Persistence & Reporting (`src/lib/database/report-store.ts`)**:
   - Persists deduplicated official alert history and shareable snapshot reports (`RPT-...`) with timestamps and provenance.
5. **Interactive Frontend (`src/app/**`, `src/components/**`)**:
   - Next.js App Router + React 19 + Tailwind CSS v4 + Recharts + React Three Fiber (`SpaceScene3D.tsx`) + jsPDF export (`PdfExportButton.tsx`).
