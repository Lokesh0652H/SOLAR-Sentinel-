# SOLAR SENTINEL

**Space Weather Intelligence · Early Warning · AI Analytics**  
*Understand the Sun. Anticipate its impact.*

SOLAR SENTINEL is a real-time space-weather intelligence platform built with Next.js App Router, TypeScript, Tailwind CSS, React Three Fiber, Recharts, Zod, and the Google Gemini API. It ingests live NOAA Space Weather Prediction Center (SWPC) and NASA DONKI telemetry, runs a deterministic six-domain scientific impact engine, renders official NASA 3D GLB assets, and provides evidence-grounded AI synthesis and exportable PDF/shareable intelligence reports.

## Quick Start

```bash
npm install
cp .env.example .env.local
# Optionally set GEMINI_API_KEY and NASA_API_KEY in .env.local
npm run dev
```

Open `http://localhost:3000`.

## Implemented Capabilities (All 40 Features Across 8 Modules)
- **Module A — Live Space-Weather Intelligence:** Mission dashboard, observed Kp monitoring, RTSW solar wind plasma, IMF Bt/Bz, and GOES X-ray flux charts.
- **Module B — Solar Event Intelligence:** GOES flare detection, NASA DONKI CME explorer, chronological solar eruption timeline, event detail pages, and activity comparison.
- **Module C — Earth & 3D Intelligence:** Official NASA Earth, Sun, and Terra GLB models via React Three Fiber, conceptual Sun-to-Earth solar wind animation, dipolar magnetosphere visualization, and clearly labeled illustrative satellite orbits.
- **Module D — AI Intelligence:** Server-side Gemini Impact Translator (`@google/genai` + Zod validation), solar event explainer, deterministic risk assessment, grounded Copilot (`/copilot`), and daily space briefings.
- **Module E — Early Warnings:** Official NOAA alert center (`/alerts`), severity tracker, deduplicated persistent alert history, custom preferences (`/settings`), and opt-in browser notifications.
- **Module F — Real-World Impact Intelligence:** Dedicated deterministic assessments & telemetry pages for GPS (`/impacts/gps`), Satellites (`/impacts/satellites`), HF Radio + D-RAP (`/impacts/radio`), Aviation context (`/impacts/aviation`), Power Grid GIC (`/impacts/power`), and Aurora (`/impacts/aurora`).
- **Module G — Forecasts, Analytics & Learning:** 3-day Kp forecast explorer (`/forecast`), WSA-Enlil propagation series, OVATION aurora oval (`/aurora`), 24h/72h/7d historical analytics (`/history`), and interactive Scientific Learning Center + quiz (`/learning`).
- **Module H — Platform Capabilities:** Expandable Evidence & Source Explorer, downloadable PDF intelligence reports (`jspdf`), live Data Health Monitor (`/data-health`), Global Event Search (`/search`), and shareable snapshot report URLs (`/reports?id=...`).

## Verification

```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
```

## Documentation & Credits
- [Architecture](docs/ARCHITECTURE.md)
- [Data Sources](docs/DATA-SOURCES.md)
- [Asset Credits & Licenses](docs/ASSET-CREDITS.md)
- [Scientific Methodology](docs/SCIENTIFIC-METHODOLOGY.md)
- [API Documentation](docs/API-DOCUMENTATION.md)
- [Prompt Engineering Log](docs/PROMPT-LOG.md)
