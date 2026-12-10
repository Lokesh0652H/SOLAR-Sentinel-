<div align="center">

# SOLAR SENTINEL

**Space-Weather Intelligence, Early Warning & Evidence-Grounded AI Platform**

*"Understand the Sun. Anticipate its impact."*

[![Next.js](https://img.shields.io/badge/Next.js-16.5.1-141614?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-4D6656?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-3.5_Flash_Lite-4285F4?style=flat-square&logo=google&logoColor=white)](https://aistudio.google.com/)
[![Google Antigravity](https://img.shields.io/badge/Built_with-Google_Antigravity-2F5D43?style=flat-square)](docs/PROMPT-LOG.md)
[![PromptWars](https://img.shields.io/badge/Hackathon-PromptWars_%C3%97_7Blocks-141614?style=flat-square)](https://hack2skill.com/event/promptwars-x-sevenblocks)
[![Three.js](https://img.shields.io/badge/Three.js-R3F_8K_Shader-141614?style=flat-square&logo=three.js&logoColor=white)](https://threejs.org/)
[![NOAA SWPC](https://img.shields.io/badge/NOAA_SWPC-12_Live_Feeds-2F5D43?style=flat-square)](https://www.swpc.noaa.gov/)
[![NASA DONKI](https://img.shields.io/badge/NASA_DONKI-Live_CMEs-141614?style=flat-square)](https://api.nasa.gov/)
[![Tests](https://img.shields.io/badge/Tests-10%2F10_Passing-4D6656?style=flat-square)](tests/scientific.test.ts)
[![Build](https://img.shields.io/badge/Build-21_Routes_Verified-2F5D43?style=flat-square)](#section-13--performance-and-verification)

<p align="center">
  <a href="#section-02--overview">Overview</a> •
  <a href="#section-03--core-capabilities">Capabilities</a> •
  <a href="#section-04--feature-deep-dives-all-40-features">Deep Dives</a> •
  <a href="#section-05--system-architecture">Architecture</a> •
  <a href="#section-06--evidence-grounded-ai-and-rules-pipeline">AI Pipeline</a> •
  <a href="#section-07--scientific-methodology-and-thresholds">Methodology</a> •
  <a href="#section-08--technology-stack">Tech Stack</a> •
  <a href="#section-09--project-structure">Structure</a> •
  <a href="#section-10--installation-and-setup">Quickstart</a> •
  <a href="#section-11--api-documentation">API</a> •
  <a href="#section-12--security-and-scientific-integrity">Security</a> •
  <a href="#section-14--development-roadmap">Roadmap</a>
</p>

---

</div>

## SECTION 01 — EXECUTIVE SUMMARY

**SOLAR SENTINEL** is an end-to-end, real-time space-weather intelligence, early-warning, and scientific visualization platform built for the **PromptWars × 7Blocks Hackathon** (Challenge 4: *Space — Space-Weather Alerts*). It continuously ingests **13 live official feeds** from the **NOAA Space Weather Prediction Center (SWPC)** and **NASA CCMC DONKI**, integrates **ISRO Aditya-L1** L1 observatory mission context, evaluates technological sensitivity across **6 infrastructure domains**, renders an **8K Day/Night Google-Earth-style 3D observatory**, and translates raw solar-terrestrial measurements into plain-language, source-cited intelligence using **Google Gemini**.

Designed around a minimal warm-stone (`#ECECE7`), crisp white Bento (`#FFFFFF`), sage-olive (`#4D6656`), warm sandstone (`#F6EFE0`), and charcoal (`#141614`) editorial aesthetic, SOLAR SENTINEL eliminates alarmist exaggeration and LLM hallucinations by placing a **deterministic Scientific Impact Rules Engine** ahead of **Zod-validated Gemini AI synthesis**.

---

## SECTION 02 — OVERVIEW

Public space-weather agencies publish rich real-time telemetry—planetary `Kp`, L1 solar wind plasma, interplanetary magnetic field (`Bt`/`Bz`), GOES X-ray fluxes, D-RAP absorption grids, OVATION auroral ovals, and WSA-Enlil propagation models—yet raw astrophysical indices are difficult for students, educators, amateur astronomers, and everyday technology users to interpret accurately.

SOLAR SENTINEL bridges this gap through four foundational engineering commitments:

1. **Deterministic Rules Before Generative AI:** Risk levels and confidence ratings are computed deterministically from documented NOAA/GOES thresholds and a 1-minute L1 coupling proxy (`V × |Bz|`) inside `evaluateDomainImpacts()`. Gemini explains verified evidence in human language—never inventing risk scores, observations, or source URLs.
2. **Strict Separation of Observations, Forecasts & Illustrations:** Live observed measurements (`Kp`, `RTSW`, `GOES XRS`), official model forecasts (`3-day Kp`, `OVATION`, `WSA-Enlil`), and conceptual 3D animations (`Sun → Earth`, `Magnetosphere`, `Terra LEO`) are explicitly separated and labeled.
3. **Zero Fabricated Telemetry:** When an upstream feed is unavailable or rate-limited, SOLAR SENTINEL surfaces `unavailable` / `degraded` status in `/data-health` and domain limitations—never treating missing data as zero risk and never substituting mock values.
4. **Actionable Everyday & Regional Context:** Includes a 1-click **Everyday Persona Switcher** (*Drone/GPS User*, *Airline Passenger*, *Aurora Chaser*, *Amateur Radio*, *Student*), **ISRO Aditya-L1 L1 Lead-Time & Indian Low-Latitude NavIC Context**, inline `?` glossary tooltips, and certified free government course links.

### Who SOLAR SENTINEL is Built For
* **Students, Educators & Curious Public:** Explore 6 tiered physics modules, a 4-parameter interactive sandbox, a searchable glossary, a 5-question quiz, and free ISRO/NASA/NOAA/SWAYAM certified courses.
* **Amateur Astronomers & Aurora Chasers:** Track live `Kp`, negative `Bz` turns, and the equirectangular **OVATION Aurora World Map** plus the **8K Day/Night 3D Globe**.
* **GNSS, Drone & Radio Enthusiasts:** Inspect real-time ionospheric scintillation indicators, D-RAP peak absorption coordinates (`lat`/`lon`), and sunlit HF propagation advisories.
* **Satellite & Grid Researchers:** Audit timestamped NOAA/NASA citations, 1-minute L1 shock coupling, WSA-Enlil arrival estimates, and export chart-embedded `jsPDF` intelligence briefings.

---

## SECTION 03 — CORE CAPABILITIES

SOLAR SENTINEL organizes **40 end-to-end capabilities** into **7 jury-friendly mission hubs** with clean pill sub-tabs (`HubTabs`) inside each hub:

| Mission Hub | Routes | Core Capabilities |
| :--- | :--- | :--- |
| **01. Overview** | `/` | 4 Bento KPI cards (`Kp`, `Solar Wind`, `IMF Bt/Bz`, `GOES X-Ray & Alerts`) with inline `?` glossary tooltips, dark 3D Sun→Earth card, L1 Lead Time / NOAA `R·S·G` / D-RAP strip, AI Impact Translator, 6-domain risk matrix, 4 instant Recharts graphs with agency cadence labels, and live alert/event feeds. |
| **02. Solar & ISRO** | `/solar`, `/solar/events`, `/solar/events/[id]`, `/isro`, `/history` | RTSW 1-min solar wind & IMF, GOES X-ray & `>=10 MeV` protons, flare detection, NASA DONKI CME explorer with `±120m` flare-to-CME correlation, ISRO Aditya-L1 7-payload matrix & L1 lead time, and 24h/72h/7d history with side-by-side 24h Kp comparison. |
| **03. 3D Observatory** | `/earth` | Custom GLSL **8K Day/Night UTC-Terminator Earth**, nightside city lights, rotating cloud shell, Rayleigh atmospheric glow, 3D OVATION aurora particles, NASA `Terra.glb` LEO orbit, bow-shock particle deflection, `FLY TO:` presets, zoom-gated Country/State/City labels, and `/api/geocode` click inspection. |
| **04. Alerts & Aurora** | `/alerts`, `/alerts/[id]`, `/forecast`, `/aurora` | Header-strict NOAA alert parser, deduplicated persistent alert history, in-app `LiveAlertToast`, 3-day `R/S/G` & `Kp` forecast, WSA-Enlil propagation time series, and equirectangular OVATION Aurora World Map with continent outlines. |
| **05. Earth Impacts** | `/impacts`, `/impacts/[domain]` | Deterministic 6-domain matrix (`gps`, `satellites`, `radio`, `aviation`, `power`, `aurora`) with evidence citations, limitations, domain charts, and **How Does This Affect Me Today?** persona switcher. |
| **06. AI Copilot** | `/copilot`, `/intelligence` | Evidence-grounded multi-turn Copilot with clean Markdown/LaTeX formatting, Impact Translator, Executive Daily Briefing (`morning`/`evening`/`shift-handover`), and expandable Evidence & Source Explorer. |
| **07. Reports & Health** | `/reports`, `/data-health`, `/learning`, `/search`, `/settings`, `/about` | Chart-embedded `jsPDF` export, serverless-proof compressed share tokens (`?id=RPT-...&r=<token>`), 14-feed Data Health Monitor, Space-Weather Academy, Global Event Search, Alert Threshold Preferences, and Asset Credits. |

---

## SECTION 04 — FEATURE DEEP DIVES (ALL 40 FEATURES)

### Module A & B — Live Telemetry & Solar Event Intelligence (Features 01–10)
* **Live 30s Background Sync (`SpaceWeatherProvider`):** Shared React Context polls `/api/space-weather` once every 30 seconds with `AbortController` cancellation and zero loading-skeleton flicker across route transitions.
* **Explicit Agency Cadence Labeling:** Every chart header displays its true satellite/agency cadence (`3-hour` planetary Kp, `1-minute` DSCOVR/SOLAR1 RTSW & GOES XRS, `5-minute` OVATION/forecast) and uses `isAnimationActive={false}` for instantaneous rendering.
* **Temporal Flare-to-CME Correlation:** `/api/solar/events` correlates GOES X-ray flares occurring within `±120` minutes of NASA DONKI CME onset times.
* **ISRO Aditya-L1 L1 Integration (`/isro`):** Documents `VELC`, `SUIT`, `SoLEXS`, `HEL1OS`, `ASPEX`, `PAPA`, and `MAG`, maps each to live NOAA/GOES/NASA proxies, computes real-time L1 ballistic lead time, and transparently notes ISSDC PRADAN (`pradan.issdc.gov.in/al1`) archive authentication requirements.

### Module C — 8K Day/Night 3D Observatory (Features 11–15)
* **Live UTC Solar Terminator Shader (`PhotorealisticEarth`):** Computes solar declination and UTC hour angle to blend `8k_earth_daymap.jpg` on the sunlit hemisphere with glowing `2k_earth_nightmap.jpg` city lights on the night hemisphere.
* **Google-Earth Zoom & Click-Anywhere Inspection (`GoogleEarthCameraRig`):** Zooms down to `minDistance = 1.18` with distance-adaptive rotation/zoom damping, `FLY TO:` presets (`Bengaluru · ISRO`, `Tromsø · Aurora`, `Cape Canaveral`, `Tokyo`, `Reykjavík`), front-hemisphere-culled `GlobeGeoLabels`, and live `/api/geocode` reverse-geocoding.
* **Bow-Shock Deflection & NASA GLBs:** Solar-wind particles deflect radially around Earth's dayside magnetopause; `Terra.glb` renders in an explicitly labeled illustrative LEO track with in-memory `.tga` fallback handling.

### Module D, E & F — AI Intelligence, Early Warnings & 6-Domain Impacts (Features 16–30)
* **Deterministic 6-Domain Rules Engine (`impact-engine.ts`):** Evaluates `gps`, `satellites`, `radio`, `aviation`, `power`, and `aurora` using `Kp`, `IMF Bz`, `Solar Wind`, `1-Min L1 Coupling`, `GOES X-Rays`, `>=10 MeV Protons`, `D-RAP`, `OVATION`, and official NOAA alerts.
* **In-App Toast & Opt-In Browser Push:** `LiveAlertToast` announces active non-quiet alerts automatically in-app, while `useAlertNotifications` fires OS notifications when enabled in `/settings` for matching categories, `Kp >= threshold`, or flare class `>= C/M/X`.

### Module G & H — Forecasts, Academy, Charted PDFs & Serverless Reports (Features 31–40)
* **Space-Weather Academy (`/learning`):** 6 physics modules with equations, 4-parameter concept sandbox with `Load Live Telemetry`, searchable glossary, 5-question scored quiz, and 8 verified free/certified courses from **ISRO–IIRS**, **SWAYAM/NPTEL**, **NOAA COMET MetEd**, and **NASA ARSET**.
* **Chart-Embedded PDF & Serverless-Proof Share Links (`/reports`):** `PdfExportButton` captures live `.recharts-wrapper svg` charts as high-DPI PNGs inside `jsPDF`; `encodeCompactReportToken` / `decodeCompactReportToken` (`zlib.deflateRawSync` + `base64url`) ensures `?id=RPT-...&r=<token>` URLs survive serverless cold starts without a database.

---

## SECTION 05 — SYSTEM ARCHITECTURE

```mermaid
flowchart TB
  subgraph Upstream["Official Scientific & Geo APIs"]
    NOAA["NOAA SWPC (12 JSON/TXT Feeds)"]
    DONKI["NASA CCMC DONKI CME API"]
    NOM["OpenStreetMap Nominatim"]
    GEM["Google Gemini API (3.5/3.6/3.7 Flash)"]
  end

  subgraph Server["Next.js 16 App Router Server Layer"]
    Cache["withServerCache (TTL + Stale Fallback)"]
    RL["checkRateLimit (Sliding-Window IP)"]
    Norm["Normalizers & UTC ISO-8601"]
    Engine["Deterministic 6-Domain Impact Engine"]
    AISvc["Gemini Service + Zod Validation"]
    Tokens["Report Store + Zlib Share Tokens"]
  end

  subgraph Client["React 19 Bento Workspace"]
    Ctx["SpaceWeatherProvider (30s Sync)"]
    R3F["8K GLSL 3D Observatory + NASA GLBs"]
    Charts["Recharts + Equirectangular Aurora Map"]
    PDF["jsPDF + SVG-to-PNG Chart Capture"]
  end

  NOAA --> Cache
  DONKI --> Cache
  NOM --> Cache
  Cache --> Norm --> Engine
  Engine --> AISvc
  GEM --> AISvc
  RL --> AISvc
  Engine --> Ctx
  AISvc --> Ctx
  Tokens --> Ctx
  Ctx --> R3F
  Ctx --> Charts
  Charts --> PDF
```

---

## SECTION 06 — EVIDENCE-GROUNDED AI AND RULES PIPELINE

1. **Telemetry Normalization:** Every NOAA/NASA endpoint is fetched with explicit 9–12s timeouts, normalized to UTC ISO-8601, and tracked via `DataSourceHealth`.
2. **Instantaneous L1 Coupling:** `computeL1CouplingIndex(speedKmS, bzNT)` computes `(speed / 400) × max(0, -Bz)` to catch CME shock onsets within 1 minute instead of waiting up to 3 hours for the next `Kp` bin.
3. **Deterministic Risk Scoring:** `evaluateDomainImpacts()` assigns `level`, `confidence`, `evidence[]`, `limitations`, and `whatToMonitor` independently of any LLM.
4. **Zod-Validated Gemini Synthesis:** `runStructuredGeminiAnalysis()` sends the verified evidence bundle to Gemini (`temperature: 0.2`, `responseMimeType: "application/json"`), validates output against `aiStructuredResponseSchema`, caches responses for `120s`, retries across Flash variants on `503`, and falls back transparently to Rules Engine output if unconfigured.

---

## SECTION 07 — SCIENTIFIC METHODOLOGY AND THRESHOLDS

| Scale / Metric | Thresholds & Classification | Primary Impact Domain(s) |
| :--- | :--- | :--- |
| **Planetary Kp (`G0–G5`)** | `Kp < 4` Quiet (`G0`) · `Kp 5` Minor (`G1`) · `Kp 6` Moderate (`G2`) · `Kp 7` Strong (`G3`) · `Kp 8` Severe (`G4`) · `Kp 9` Extreme (`G5`) | GPS/GNSS, Power Grid GICs, Aurora |
| **1-Min L1 Coupling** | `(V / 400) × max(0, -Bz)`: `≥ 10` Elevated Onset · `≥ 18` Strong Onset · `≥ 22` High GPS/Power Sensitivity | Real-time CME shock detection |
| **GOES X-Ray (`R0–R5`)** | `10⁻⁷` B · `10⁻⁶` C · `10⁻⁵` M1 (`R1`) · `5×10⁻⁵` M5 (`R2`) · `10⁻⁴` X1 (`R3`) · `10⁻³` X10 (`R4`) · `2×10⁻³` X20 (`R5`) | Sunlit HF Radio (D-RAP), Aviation |
| **GOES Protons (`S0–S5`)** | `≥10 MeV`: `10` pfu (`S1`) · `100` (`S2`) · `1,000` (`S3`) · `10,000` (`S4`) · `100,000` (`S5`) | Satellite Charging, Polar Aviation |

Full methodology details are documented in [`docs/SCIENTIFIC-METHODOLOGY.md`](docs/SCIENTIFIC-METHODOLOGY.md).

---

## SECTION 08 — TECHNOLOGY STACK

| Layer | Technology & Purpose |
| :--- | :--- |
| **Core Framework** | Next.js `16.5.1` (App Router, Turbopack), React `19.3.1`, TypeScript `5` |
| **UI & Styling** | Tailwind CSS `v4.3.3`, Geist Sans/Mono, Lucide Icons, Framer Motion |
| **3D Graphics** | Three.js, `@react-three/fiber`, `@react-three/drei`, Custom GLSL Shaders |
| **Data Visualization** | Recharts (`isAnimationActive={false}`), Equirectangular SVG World Map |
| **AI & Validation** | `@google/genai` (`gemini-3.5-flash-lite` + 503 fallback), Zod runtime schemas |
| **PDF & Persistence** | `jsPDF` (SVG→PNG chart capture), `zlib` compressed URL tokens + JSON disk cache |
| **Testing** | Node.js `node:test` + `tsx` (10 unit & mocked-fetch integration tests) |

---

## SECTION 09 — PROJECT STRUCTURE

```text
solar-sentinel/
├── public/
│   ├── models/                    # NASA Earth_1_12756.glb, Sun_1_1391000.glb, Terra.glb
│   └── textures/                  # 8k_earth_daymap.jpg, 2k_earth_nightmap.jpg, 2k_earth_clouds.jpg, 2k_sun.jpg
├── src/
│   ├── app/
│   │   ├── api/                   # 16 typed Route Handlers (space-weather, solar, cme, alerts, forecast, aurora, impacts, history, data-health, geocode, ai/*, reports/*)
│   │   ├── alerts/                # Official Alert Center + /alerts/[id]
│   │   ├── aurora/                # OVATION Aurora World Map Explorer
│   │   ├── copilot/               # Evidence-Grounded Copilot Chat
│   │   ├── data-health/           # 14-Feed Observability Matrix
│   │   ├── earth/                 # 8K Google-Earth 3D Observatory
│   │   ├── forecast/              # 3-Day Kp Forecast & WSA-Enlil
│   │   ├── history/               # 24h/72h/7d History & 24h Side-by-Side Comparison
│   │   ├── impacts/               # 6-Domain Matrix, Everyday Personas & /impacts/[domain]
│   │   ├── intelligence/          # AI Impact Translator & Daily Briefing
│   │   ├── isro/                  # ISRO Aditya-L1 L1 Context & 7-Payload Matrix
│   │   ├── learning/              # Advanced Academy, 4-Param Sandbox, Glossary, Quiz & Gov Courses
│   │   ├── reports/               # PDF Export & Serverless Shareable Reports
│   │   ├── search/, settings/, solar/, about/, page.tsx, layout.tsx, globals.css
│   ├── components/
│   │   ├── earth/                 # SpaceScene3D.tsx & SpaceSceneWrapper.tsx
│   │   ├── intelligence/          # AiAnalysisPanel.tsx
│   │   ├── layout/                # AppShell.tsx (7-Hub Navigation)
│   │   ├── shared/                # HubTabs, GlossaryTerm, LiveAlertToast, PdfExportButton, UiPrimitives
│   │   └── visualization/         # TelemetryCharts.tsx
│   ├── config/theme.ts
│   ├── hooks/useSpaceWeather.tsx  # SpaceWeatherProvider (30s sync) & Alert Notifications
│   ├── lib/                       # ai/, caching/, database/, isro/, nasa/, noaa/, risk-engine/, scientific/, validation/
│   └── types/space-weather.ts
├── docs/                          # ARCHITECTURE.md, DATA-SOURCES.md, ASSET-CREDITS.md, API-DOCUMENTATION.md, SCIENTIFIC-METHODOLOGY.md, PROMPT-LOG.md (30 prompts)
├── tests/scientific.test.ts       # 10 unit & mocked integration tests
├── .env.example
└── package.json
```

---

## SECTION 10 — INSTALLATION AND SETUP

```bash
git clone https://github.com/Lokesh0652H/SOLAR-Sentinel-.git
cd SOLAR-Sentinel-
npm install
cp .env.example .env.local
```

Configure `.env.local` (kept out of Git via `.gitignore`):

```env
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
NASA_API_KEY=your_nasa_api_key
```

Run in development or production mode:

```bash
npm run dev
# or
npm run build && npm run start
```

---

## SECTION 11 — API DOCUMENTATION

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/space-weather` | Full normalized `SpaceWeatherSnapshot` (live telemetry, 6-domain impacts, health, alerts) |
| `GET` | `/api/solar` | RTSW solar wind & IMF, GOES X-ray flux, flares, and proton flux |
| `GET` | `/api/solar/events` | GOES flares, DONKI CMEs, official alerts, and `±120m` flare-to-CME correlation timeline |
| `GET` | `/api/cme` | NASA DONKI CMEs + NOAA WSA-Enlil model time series |
| `GET` | `/api/alerts` | Deduplicated official NOAA SWPC alert archive + R/S/G outlook |
| `GET` | `/api/forecast` | Observed Kp, 3-day Kp forecast, WSA-Enlil series, and DONKI Enlil runs |
| `GET` | `/api/aurora` | Latest NOAA OVATION auroral oval probability grid + peak Kp |
| `GET` | `/api/impacts` | Deterministic 6-domain `ImpactAssessment[]` matrix |
| `GET` | `/api/history?hours=24\|72\|168` | Time-window filtered telemetry for historical comparison |
| `GET` | `/api/data-health` | Per-feed latency, cache age, source timestamp, and Gemini readiness |
| `GET` | `/api/geocode?lat=...&lon=...` | Cached reverse-geocoding for 3D globe clicks with polar/ocean fallback |
| `POST` | `/api/ai/analyze` | Rate-limited, 120s-cached structured Gemini + Rules Engine analysis |
| `POST` | `/api/ai/chat` | Rate-limited grounded Copilot Q&A with live citations |
| `POST` | `/api/ai/briefing` | Rate-limited executive morning/evening/shift-handover briefing |
| `GET/POST` | `/api/reports/generate` | Lists or snapshots live telemetry into a shareable `RPT-...` record + token |
| `GET` | `/api/reports/[id]?r=<token>` | Retrieves report from disk/memory or restores from compressed serverless token |

Full schemas and payload details are in [`docs/API-DOCUMENTATION.md`](docs/API-DOCUMENTATION.md).

---

## SECTION 12 — SECURITY AND SCIENTIFIC INTEGRITY

* **Server-Only API Keys:** `GEMINI_API_KEY` and `NASA_API_KEY` are accessed strictly in server-side Route Handlers and never exposed to the browser.
* **IP Rate Limiting:** AI and report generation endpoints enforce sliding-window IP throttling (`src/lib/caching/rate-limit.ts`), returning HTTP `429` with `Retry-After`.
* **Runtime Schema Validation:** All Gemini JSON outputs are validated with `zod` before rendering.
* **Header-Strict Alert Parsing:** Official NOAA alerts classify severity from message codes and headlines rather than body footnotes.

---

## SECTION 13 — PERFORMANCE AND VERIFICATION

* **TypeScript Check:** `npx tsc --noEmit` — passes with `0` errors.
* **Automated Test Suite (`npm test`):** **10/10 tests passing** via `tsx --test tests/scientific.test.ts` (covering `G/R/S` thresholds, UTC normalization, header-strict alert parsing, L1 shock coupling onset, missing-data safety, Zod validation, mocked-fetch NOAA Kp & D-RAP lat/lon grid parsing, and serverless report token round-trips).
* **Lint & Production Build:** `npm run lint` (`0` errors) and `npm run build` (**21/21** App Router pages + **16** API routes compiled with Turbopack).
* **Live Browser QA:** Verified across `/`, `/earth`, `/isro`, `/alerts`, `/impacts`, `/history`, `/aurora`, `/copilot`, `/learning`, `/reports`, and `/data-health` (`14/14` operational feeds, `0` console errors).

---

## SECTION 14 — DEVELOPMENT ROADMAP

### Completed
- [x] Live integration of 12 NOAA SWPC feeds + NASA DONKI CME catalog (`14/14` operational).
- [x] Deterministic 6-domain Scientific Impact Rules Engine with 1-minute L1 coupling proxy.
- [x] Server-side Gemini AI synthesis (`gemini-3.5-flash-lite`) with Zod validation, 120s cache, rate limiting, and `503` auto-fallback.
- [x] 8K Day/Night UTC-terminator GLSL Earth, solar corona, bow-shock particles, NASA GLBs, zoom-gated geo-labels, and `/api/geocode`.
- [x] ISRO Aditya-L1 L1 context & Indian low-latitude NavIC scintillation view.
- [x] Equirectangular OVATION Aurora World Map, 24h side-by-side comparison, everyday personas, and Space-Weather Academy with certified ISRO/NASA/NOAA courses.
- [x] Chart-embedded `jsPDF` export and serverless-proof shareable report tokens (`?id=RPT-...&r=<token>`).

### Planned
- [ ] Real-time TLE orbital propagation (SGP4) for live GOES, DSCOVR, and Terra positions.
- [ ] Optional Supabase / PostgreSQL backend for multi-month historical alert archiving across serverless instances.
- [ ] Regional GNSS TEC map integration when public real-time gridded TEC feeds are available.

---

## SECTION 15 — ASSET CREDITS AND LICENSING

* **NASA / JPL-Caltech 3D Models:** `Earth_1_12756.glb`, `Sun_1_1391000.glb`, and `Terra.glb` used under NASA Media Usage Guidelines.
* **Solar System Scope Textures:** `8k_earth_daymap.jpg`, `2k_earth_nightmap.jpg`, `2k_earth_clouds.jpg`, and `2k_sun.jpg` used under **CC BY 4.0**.
* **Scientific & Geo Data:** NOAA SWPC, NASA CCMC DONKI, ISRO ISSDC PRADAN mission reference, and OpenStreetMap Nominatim.

See [`docs/ASSET-CREDITS.md`](docs/ASSET-CREDITS.md), [`docs/DATA-SOURCES.md`](docs/DATA-SOURCES.md), and [`docs/PROMPT-LOG.md`](docs/PROMPT-LOG.md) for complete documentation.

---

<div align="center">
  <sub>SOLAR SENTINEL © 2026 · Built with Google Antigravity for PromptWars × 7Blocks (Space Track) · <a href="docs/PROMPT-LOG.md">30-Prompt Engineering Log</a></sub>
</div>
