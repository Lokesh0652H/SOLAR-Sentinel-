<div align="center">

# SOLAR SENTINEL

**Space-Weather Intelligence, Early Warning & Evidence-Grounded AI Platform**

*"Understand the Sun. Anticipate its impact."*

[![Next.js](https://img.shields.io/badge/Next.js-16.5.1-141614?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-4D6656?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-3.5_Flash_Lite-4285F4?style=flat-square&logo=google&logoColor=white)](https://aistudio.google.com/)
[![Three.js](https://img.shields.io/badge/Three.js-R3F_8K_Shader-141614?style=flat-square&logo=three.js&logoColor=white)](https://threejs.org/)
[![NOAA SWPC](https://img.shields.io/badge/Data-NOAA_SWPC_%2B_NASA_DONKI-2F5D43?style=flat-square)](https://www.swpc.noaa.gov/)
[![Tests](https://img.shields.io/badge/Tests-10%2F10_Passing-4D6656?style=flat-square)](tests/scientific.test.ts)

<p align="center">
  <a href="#section-02--overview">Overview</a> •
  <a href="#section-03--core-capabilities">Capabilities</a> •
  <a href="#section-04--system-architecture">Architecture</a> •
  <a href="#section-05--evidence-grounded-pipeline">AI Pipeline</a> •
  <a href="#section-06--technology-stack">Tech Stack</a> •
  <a href="#section-07--project-structure">Structure</a> •
  <a href="#section-08--installation-and-setup">Quickstart</a> •
  <a href="#section-09--api-documentation">API</a> •
  <a href="#section-10--scientific-integrity-and-security">Integrity</a> •
  <a href="#section-11--asset-credits-and-licensing">Credits</a>
</p>

---

</div>

## SECTION 01 — EXECUTIVE SUMMARY

**SOLAR SENTINEL** is an end-to-end, real-time space-weather intelligence and early-warning platform built for the **PromptWars × 7Blocks Hackathon** (Challenge 4: *Space — Space-Weather Alerts*). It ingests **13 live official feeds** from **NOAA Space Weather Prediction Center (SWPC)** and **NASA CCMC DONKI**, integrates **ISRO Aditya-L1** L1 observatory context, computes deterministic risk assessments across **6 technological domains**, renders an **8K Day/Night Google-Earth-style 3D observatory**, and translates complex solar-terrestrial telemetry into plain-language intelligence using **Google Gemini**.

Designed around a minimal warm-stone, white Bento, sage-olive, and charcoal aesthetic, SOLAR SENTINEL eliminates alarmist speculation and LLM hallucinations by placing a **deterministic Scientific Impact Rules Engine** ahead of **Zod-validated Gemini AI synthesis**.

---

## SECTION 02 — OVERVIEW

Public space-weather feeds contain invaluable telemetry—planetary `Kp`, L1 solar wind plasma, interplanetary magnetic field (`Bt`/`Bz`), GOES X-ray fluxes, D-RAP absorption grids, OVATION aurora ovals, and WSA-Enlil forecasts—but raw astrophysical indices are difficult for students, everyday technology users, and operators to interpret accurately.

SOLAR SENTINEL solves this through three core engineering principles:

1. **Deterministic Rules Before Generative AI:** Risk levels and confidence ratings are computed deterministically from documented NOAA/GOES thresholds and a 1-minute L1 coupling proxy (`V × |Bz|`). Gemini translates verified evidence into human language—never inventing risk scores, observations, or source URLs.
2. **Strict Separation of Observations, Forecasts & Illustrations:** Observed telemetry (`Kp`, `RTSW`, `GOES XRS`), official forecasts (`3-day Kp`, `OVATION`, `WSA-Enlil`), and conceptual 3D animations (`Sun → Earth`, `Magnetosphere`) are explicitly labeled and never conflated.
3. **Zero Fabricated Telemetry:** Missing or rate-limited feeds surface transparently in `/data-health` and domain limitations (`unavailable` state) rather than defaulting to zero risk.

### Who SOLAR SENTINEL is Built For
* **Everyday Technology Users & Students:** Understand how solar storms affect GPS/drones, airline flights, shortwave radio, and aurora viewing via the **Everyday Persona Mode** and **Space-Weather Academy**.
* **Amateur Astronomers & Aurora Chasers:** Inspect the equirectangular **OVATION Aurora World Map** and **8K Day/Night 3D Globe** with live city lights and click-anywhere coordinates.
* **Satellite, GNSS & Grid Researchers:** Audit timestamped NOAA/NASA/ISRO L1 evidence, 1-minute coupling shocks, D-RAP peak coordinates, and exportable PDF intelligence briefings.

---

## SECTION 03 — CORE CAPABILITIES

SOLAR SENTINEL delivers **40 capabilities** organized into **7 mission hubs**:

| Hub | Route(s) | Key Capabilities |
| :--- | :--- | :--- |
| **Overview** | `/` | Live 30s-synced Bento KPIs (`Kp`, `Wind`, `IMF Bt/Bz`, `GOES X-Ray`), inline `?` glossary tooltips, 3D Sun→Earth card, L1/Scales/D-RAP strip, AI Impact Translator, 4 instant Recharts graphs, active alerts & events. |
| **Solar & ISRO** | `/solar`, `/solar/events`, `/isro`, `/history` | RTSW 1-min wind & IMF, GOES X-ray flux, flare detection, NASA DONKI CME explorer with `±120m` flare-to-CME correlation, ISRO Aditya-L1 7-payload matrix & L1 lead time, 24h/72h/7d history & 24h side-by-side comparison. |
| **3D Observatory** | `/earth` | Custom GLSL **8K Day/Night UTC-Terminator Earth**, city lights, rotating clouds, Rayleigh atmosphere, OVATION 3D aurora points, NASA `Terra.glb` LEO orbit, bow-shock particle deflection, `FLY TO:` presets, zoom-gated Country/State/City labels, and `/api/geocode` click inspection. |
| **Alerts & Aurora** | `/alerts`, `/alerts/[id]`, `/forecast`, `/aurora` | Header-strict NOAA alert parser, deduplicated alert history, in-app `LiveAlertToast`, 3-day `R/S/G` & `Kp` forecast, WSA-Enlil propagation series, and equirectangular OVATION Aurora World Map. |
| **Earth Impacts** | `/impacts`, `/impacts/[domain]` | Deterministic 6-domain matrix (`gps`, `satellites`, `radio`, `aviation`, `power`, `aurora`) + **How Does This Affect Me Today?** persona switcher. |
| **AI Copilot** | `/copilot`, `/intelligence` | Evidence-grounded multi-turn Copilot with Markdown/LaTeX formatting, Impact Translator, Executive Daily Briefing (`morning`/`evening`/`shift-handover`), and Evidence Explorer. |
| **Reports & Health** | `/reports`, `/data-health`, `/learning`, `/search`, `/settings`, `/about` | Chart-embedded `jsPDF` export, serverless-proof compressed share tokens (`?id=RPT-...&r=<token>`), 14-feed Data Health Monitor, Space-Weather Academy (6 modules, 4-param sandbox, 5-question quiz, certified ISRO/NASA/NOAA courses), Global Search, and Alert Preferences. |

---

## SECTION 04 — SYSTEM ARCHITECTURE

```mermaid
flowchart LR
  NOAA["NOAA SWPC (12 Feeds)"] --> Cache["Server Cache & Rate Limiter"]
  NASA["NASA DONKI CMEs"] --> Cache
  Cache --> Rules["Deterministic 6-Domain Rules Engine"]
  Rules --> API["Next.js App Router API (/api/*)"]
  Rules --> Gemini["Server-Side Gemini 3.5 Flash-Lite (Zod)"]
  Gemini --> API
  API --> UI["7-Hub Bento UI + Recharts + 8K R3F 3D"]
  UI --> PDF["Charted jsPDF & Serverless Share Tokens"]
```

---

## SECTION 05 — EVIDENCE-GROUNDED PIPELINE

1. **Ingestion & Normalization:** Live fetchers validate upstream NOAA/NASA responses, normalize timestamps to ISO-8601 UTC, and track latency/cache age.
2. **Instantaneous L1 Coupling & Thresholds:** `computeL1CouplingIndex` evaluates `(speed / 400) × max(0, -Bz)` alongside 3-hour `Kp`, GOES X-ray classes, `>=10 MeV` protons, and D-RAP lat/lon grids.
3. **Rules-First Assessment:** `evaluateDomainImpacts` produces severity, confidence, evidence citations, limitations, and monitoring advice for all 6 domains.
4. **Zod-Validated AI Synthesis:** `runStructuredGeminiAnalysis` feeds the verified evidence bundle to Gemini with multi-model `503` fallback (`gemini-3.5-flash-lite` → `gemini-3.6-flash` → `gemini-3.7-flash`), `120s` response caching, and automatic deterministic fallback when offline.

---

## SECTION 06 — TECHNOLOGY STACK

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js `16.5.1` (App Router, Turbopack), React `19.3.1`, TypeScript `5` |
| **Styling & Motion** | Tailwind CSS `v4`, Lucide Icons, Framer Motion |
| **3D Visualization** | Three.js, React Three Fiber, `@react-three/drei`, Custom GLSL Shaders |
| **Charts & PDF** | Recharts (`isAnimationActive={false}`), `jsPDF` (with SVG→PNG chart capture) |
| **AI & Validation** | `@google/genai` (`gemini-3.5-flash-lite`), Zod runtime schemas |
| **Testing** | Node.js `node:test` + `tsx` (Unit & Mocked-Fetch Integration Tests) |

---

## SECTION 07 — PROJECT STRUCTURE

```text
solar-sentinel/
├── public/
│   ├── models/                 # NASA Earth_1_12756.glb, Sun_1_1391000.glb, Terra.glb
│   └── textures/               # Solar System Scope 8K/2K Earth & Sun textures
├── src/
│   ├── app/                    # 21 App Router pages + 16 API route handlers (/api/*)
│   ├── components/
│   │   ├── earth/              # SpaceScene3D.tsx (8K GLSL Globe, Fly-To, GeoLabels)
│   │   ├── intelligence/       # AiAnalysisPanel.tsx & Evidence Explorer
│   │   ├── layout/             # AppShell.tsx (7-Hub Navigation & Top Bar)
│   │   ├── shared/             # HubTabs, GlossaryTerm, LiveAlertToast, PdfExportButton
│   │   └── visualization/      # TelemetryCharts.tsx & Equirectangular Aurora Map
│   ├── config/theme.ts         # Centralized Bento & severity tokens
│   ├── hooks/useSpaceWeather.tsx
│   ├── lib/
│   │   ├── ai/                 # gemini-service.ts (caching + multi-model fallback)
│   │   ├── caching/            # memory-cache.ts & rate-limit.ts
│   │   ├── database/           # report-store.ts (disk + serverless-proof tokens)
│   │   ├── isro/               # aditya-l1.ts (7-payload L1 mission context)
│   │   ├── nasa/               # donki-client.ts
│   │   ├── noaa/               # noaa-client.ts & snapshot-service.ts
│   │   ├── risk-engine/        # impact-engine.ts (6-domain rules)
│   │   ├── scientific/         # thresholds.ts & geo-labels.ts
│   │   └── validation/         # ai-schemas.ts (Zod)
│   └── types/space-weather.ts
├── docs/                       # ARCHITECTURE, DATA-SOURCES, ASSET-CREDITS, PROMPT-LOG (24 prompts)
├── tests/scientific.test.ts    # 10 unit & mocked integration tests
└── .env.example
```

---

## SECTION 08 — INSTALLATION AND SETUP

```bash
git clone https://github.com/Lokesh0652H/SOLAR-Sentinel-.git
cd SOLAR-Sentinel-
npm install
cp .env.example .env.local
```

Configure `.env.local` (never commit real keys):

```env
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
NASA_API_KEY=your_nasa_api_key
```

Run locally:

```bash
npm run dev
# Open http://localhost:3000
```

Verify types, tests, lint, and production build:

```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
```

---

## SECTION 09 — API DOCUMENTATION

* **Telemetry & Science (`GET`):** `/api/space-weather`, `/api/solar`, `/api/solar/events`, `/api/cme`, `/api/alerts`, `/api/forecast`, `/api/aurora`, `/api/impacts`, `/api/history?hours=24|72|168`, `/api/data-health`, `/api/geocode?lat=...&lon=...`
* **AI & Reporting (`POST` / `GET`):** `/api/ai/analyze`, `/api/ai/chat`, `/api/ai/briefing`, `/api/reports/generate`, `/api/reports/[id]?r=<token>`

Full request/response contracts are documented in [`docs/API-DOCUMENTATION.md`](docs/API-DOCUMENTATION.md).

---

## SECTION 10 — SCIENTIFIC INTEGRITY AND SECURITY

* **Server-Only Secrets:** `GEMINI_API_KEY` and `NASA_API_KEY` are read exclusively in Next.js Route Handlers and never bundled into client JavaScript.
* **Rate Limiting:** AI and report POST endpoints enforce sliding-window IP throttling (`429` with `Retry-After`).
* **Transparent Limitations:** Every assessment cites exact UTC timestamps, source URLs, and methodological boundaries (see [`docs/SCIENTIFIC-METHODOLOGY.md`](docs/SCIENTIFIC-METHODOLOGY.md)).

---

## SECTION 11 — ASSET CREDITS AND LICENSING

* **NASA / JPL-Caltech 3D Models:** `Earth_1_12756.glb`, `Sun_1_1391000.glb`, and `Terra.glb` used under NASA Media Usage Guidelines.
* **Solar System Scope Textures:** `8k_earth_daymap.jpg`, `2k_earth_nightmap.jpg`, `2k_earth_clouds.jpg`, and `2k_sun.jpg` used under **CC BY 4.0**.
* **Data & Reverse Geocoding:** NOAA SWPC, NASA CCMC DONKI, ISRO ISSDC PRADAN reference metadata, and OpenStreetMap Nominatim.

See [`docs/ASSET-CREDITS.md`](docs/ASSET-CREDITS.md) and [`docs/DATA-SOURCES.md`](docs/DATA-SOURCES.md) for the complete inventory.

---

<div align="center">
  <sub>SOLAR SENTINEL © 2026 · Built for PromptWars × 7Blocks (Space Track) · <a href="docs/PROMPT-LOG.md">24-Prompt Engineering Log</a></sub>
</div>
