# SOLAR SENTINEL — Master Prompt Engineering Log (24 Detailed Prompts)
**Hackathon:** PromptWars × 7Blocks (Challenge 4: Space — Space-Weather Alerts)  
**Product:** SOLAR SENTINEL (*"Understand the Sun. Anticipate its impact."*)  
**Stack:** Next.js 16 App Router · TypeScript · Tailwind CSS v4 · React Three Fiber · Three.js · Recharts · Zod · Google Gemini API · jsPDF

---

## Phase 1 — Architecture & Minimal Bento Design System

### Prompt 01 — Project Scaffolding & Strict Domain Contracts
> Act as a principal software architect. Initialize a Next.js App Router TypeScript application (`solar-sentinel`) with strict type safety. Define normalized scientific data contracts in `src/types/space-weather.ts` covering `KpObservation`, `KpForecastPoint`, `SolarWindPoint`, `MagFieldPoint`, `XrayFluxPoint`, `ProtonFluxPoint`, `SolarFlareEvent`, `CMEEvent`, `EnlilPrediction`, `OfficialAlert`, `AuroraForecast`, `DrapSnapshot`, `ImpactAssessment` (across 6 domains: `gps`, `satellites`, `radio`, `aviation`, `power`, `aurora`), `AIAnalysisOutput`, `DataSourceHealth`, `UserPreferences`, and `SavedReportRecord`. Require explicit UTC ISO-8601 timestamps and source URLs on every scientific record.

### Prompt 02 — Minimal Warm-Stone & Sage-Olive Bento Design System
> Establish centralized design tokens in `src/config/theme.ts` and `src/app/globals.css` inspired by minimal editorial telemetry dashboards: warm-stone canvas (`#ECECE7`), crisp white Bento cards (`#FFFFFF`), soft mint (`#E8F1EB`) and warm sandstone (`#F6EFE0`) accent cards, deep sage-olive hero surfaces (`#4D6656`), and an obsidian (`#141614`) left navigation rail. Pair clean grotesque sans-serif (`Geist`) with tabular monospace (`Geist Mono`) for all numeric telemetry and UTC timestamps. Build reusable primitives (`SeverityBadge`, `PanelHeader`, `LoadingPanel`, `ErrorPanel`, `EmptyPanel`) in `src/components/shared/UiPrimitives.tsx`.

### Prompt 03 — 7-Hub Jury-Friendly Navigation & Hub Sub-Tabs
> Refactor the navigation architecture in `src/components/layout/AppShell.tsx` and `src/components/shared/HubTabs.tsx` so judges can locate every capability without cognitive overload. Consolidate the sidebar into 7 labeled mission hubs (`Overview`, `Solar & ISRO`, `3D Observatory`, `Alerts & Aurora`, `Earth Impacts`, `AI Copilot`, `Reports & Health`) plus `Settings`, with a pill-shaped global search bar, live UTC pill, active alert counter badge, and responsive mobile drawer. Inside grouped hubs, render a clean `HubTabs` pill bar for one-click switching between sub-views.

### Prompt 04 — Shared Client Telemetry Context & In-App Alert Toasts
> Eliminate duplicate `/api/space-weather` fetches and loading skeleton flashes across route transitions by implementing `SpaceWeatherProvider` in `src/hooks/useSpaceWeather.tsx` wrapped around the root layout (`src/app/layout.tsx`). Configure a 30-second background sync with `AbortController` cancellation and in-flight deduplication. Implement `useAlertNotifications` wired to user preferences (`enabledCategories`, `kpAlertThreshold`, `xrayAlertClass`) and add `LiveAlertToast` (`src/components/shared/LiveAlertToast.tsx`) so active non-quiet NOAA alerts surface immediately in-app without requiring OS notification permission.

---

## Phase 2 — Live NOAA SWPC, NASA DONKI & ISRO Data Pipelines

### Prompt 05 — Live Endpoint Verification & Server Caching Layer
> Before writing ingestion code, probe all candidate NOAA SWPC and NASA DONKI endpoints live to verify availability and exact JSON/text schemas. Replace deprecated `/products/solar-wind/*-7-day.json` URLs (404) with active `rtsw_wind_1m.json` and `rtsw_mag_1m.json` endpoints, and handle both object-based and array-of-arrays Kp schemas defensively. Implement `withServerCache` in `src/lib/caching/memory-cache.ts` to deduplicate concurrent upstream requests, enforce timeouts, preserve stale-on-error fallbacks, and emit per-feed `DataSourceHealth` diagnostics.

### Prompt 06 — Planetary Kp, RTSW Solar Wind & IMF Normalization
> Build typed fetchers in `src/lib/noaa/noaa-client.ts` for `fetchKpObserved`, `fetchKpForecast`, `fetchSolarWindPlasma`, and `fetchSolarWindMag`. Filter real-time solar wind streams to active spacecraft (`DSCOVR` / `ACE` / `SOLAR1`) when available, normalize `bz_gsm ?? bz_gse`, downsample high-frequency 1-minute arrays cleanly for chart performance, and attach explicit agency update cadences (`3-hour` Kp vs. `1-minute` RTSW) to every chart header.

### Prompt 07 — GOES X-Ray Flux, Flares, Protons & D-RAP Lat/Lon Parsing
> Implement `fetchXrayFlux`, `fetchSolarFlares`, `fetchProtonFlux`, and `fetchDrapSnapshot` in `src/lib/noaa/noaa-client.ts`. Separate GOES short (`0.05–0.4 nm`) and long (`0.1–0.8 nm`) X-ray channels, classify flares using documented flux thresholds, extract `>=10 MeV` proton flux for S-scale evaluation, and upgrade `fetchDrapSnapshot` to parse longitude columns and latitude rows from `drap_global_frequencies.txt` into `peakLatitude`, `peakLongitude`, and `regionSummary`.

### Prompt 08 — NASA DONKI CME Catalog & Flare-to-CME Correlation
> Build `src/lib/nasa/donki-client.ts` to ingest 14-day CME records and associated `WSA-Enlil` model runs from `https://api.nasa.gov/DONKI/CME` using `NASA_API_KEY` (with graceful `unavailable` handling on rate limits—never fabricating CMEs). In `src/app/api/solar/events/route.ts`, merge GOES flares, DONKI CMEs, and official NOAA alerts into a unified chronological timeline, flagging temporal flare-to-CME correlations within a `±120`-minute window.

### Prompt 09 — ISRO Aditya-L1 Context & Indian Low-Latitude Ionosphere
> Create `src/lib/isro/aditya-l1.ts` and `src/app/isro/page.tsx` integrating ISRO's Aditya-L1 L1 mission context. Document all 7 scientific payloads (`VELC`, `SUIT`, `SoLEXS`, `HEL1OS`, `ASPEX`, `PAPA`, `MAG`), map each instrument to its live NOAA/GOES/NASA telemetry proxy inside Solar Sentinel, compute dynamic L1-to-Earth ballistic transit lead time (`1,500,000 km / windSpeed`), highlight Indian low-latitude / NavIC Equatorial Ionization Anomaly scintillation sensitivity, and transparently disclose that ISSDC PRADAN (`pradan.issdc.gov.in/al1`) distributes authenticated FITS/HDF5/CSV archives rather than an unauthenticated JSON API.

---

## Phase 3 — Scientific Impact Engine & Forecast Models

### Prompt 10 — Official NOAA Scales & Header-Strict Alert Classification
> Implement `src/lib/scientific/thresholds.ts` with `classifyKpIndex` (`G0–G5`), `classifyXrayFlux` (`A/B/C/M/X`, `R0–R5`), `classifyProtonFlux` (`S0–S5`), and `parseOfficialAlert`. Parse official alert category and severity strictly from the `Space Weather Message Code` (`WARK`, `ALTK`, `ALTEF3`, `ALTPX`, `ALTX`, `SUM`, `CAN`) and headline line rather than scanning full message bodies, preventing historical footnotes from triggering false severity escalation.

### Prompt 11 — 1-Minute L1 Coupling Proxy & Six-Domain Rules Engine
> Build a deterministic Scientific Impact Rules Engine in `src/lib/risk-engine/impact-engine.ts` (`evaluateDomainImpacts`) completely independent of the LLM. Compute a 1-minute L1 coupling proxy (`computeL1CouplingIndex`: `(speed / 400) × max(0, -Bz)`) so sudden CME shocks immediately update `gps` and `power` assessments instead of lagging up to 3 hours behind planetary Kp bins. Never treat missing telemetry as zero risk (`unavailable`), and never assert confirmed infrastructure outages.

### Prompt 12 — 3-Day Forecast, WSA-Enlil & Equirectangular Aurora World Map
> Build `/forecast` (`src/app/forecast/page.tsx`) and `/aurora` (`src/app/aurora/page.tsx`) with dedicated API routes (`/api/forecast`, `/api/aurora`). Plot official 3-day Kp forecasts and WSA-Enlil ambient/CME speed projections separately from observed measurements. Replace basic scatter dots in `AuroraOvalPlot` (`src/components/visualization/TelemetryCharts.tsx`) with an equirectangular SVG world map (`viewBox="-180 -90 360 180"`) rendering continent landmasses beneath live NOAA OVATION probability coordinates.

### Prompt 13 — Everyday Persona Switcher & Side-by-Side 24h Comparison
> Add an everyday-user **"How Does This Affect Me Today?"** persona switcher (`Drone / GPS User`, `Airline Passenger`, `Aurora Chaser`, `Amateur Radio`, `Student / Curious`) on `/impacts` (`src/app/impacts/page.tsx`) that translates technical assessments into plain-language daily takeaways. On `/history` (`src/app/history/page.tsx`), implement 24h / 72h / 168h window filtering alongside a side-by-side `Latest 24h vs. Prior 24h` Kp comparison chart.

---

## Phase 4 — Evidence-Grounded Gemini AI & Rate Limiting

### Prompt 14 — Server-Side Gemini Integration, Zod Schemas & Auto-Fallback
> Implement server-side AI synthesis in `src/lib/ai/gemini-service.ts` using `@google/genai` with runtime Zod validation (`src/lib/validation/ai-schemas.ts`). Ground every call strictly in the live `SpaceWeatherSnapshot` and deterministic `ImpactAssessment[]` evidence bundle, enforcing UTC timestamps and verbatim source URLs. Implement automatic multi-model fallback across `gemini-3.5-flash-lite`, `gemini-3.6-flash`, and `gemini-3.7-flash` on transient `503` spikes, and fall back transparently to deterministic Rules Engine output if `GEMINI_API_KEY` is missing or unavailable.

### Prompt 15 — Sliding-Window IP Rate Limiting & AI Response Caching
> Protect all AI and report generation endpoints (`/api/ai/analyze`, `/api/ai/chat`, `/api/ai/briefing`, `/api/reports/generate`) with a sliding-window IP rate limiter (`src/lib/caching/rate-limit.ts`) returning HTTP `429` with `Retry-After` headers. Add 120-second server-side response caching in `runStructuredGeminiAnalysis` so concurrent visitors loading `/` share cached syntheses without exhausting API quotas.

### Prompt 16 — Grounded Copilot Q&A with Markdown & LaTeX Sanitization
> Build `/copilot` (`src/app/copilot/page.tsx`) backed by `POST /api/ai/chat`, featuring suggested operator questions, multi-turn context, and clickable NOAA/NASA citation pills. Implement a lightweight inline formatter (`FormattedMessage`, `cleanLatexTokens`) that renders `**bold**`, inline `` `code` ``, and bullet lists cleanly while stripping raw inline LaTeX markers (`$...$`, `\text{...}`).

---

## Phase 5 — 8K Day/Night 3D Observatory & Interactive Academy

### Prompt 17 — Open-Source-First NASA GLB Assets & Attribution Inventory
> Follow an open-source-first asset strategy: download official NASA GLB models (`Earth_1_12756.glb`, `Sun_1_1391000.glb`, `Terra.glb`) and CC-BY-4.0 Solar System Scope planetary textures (`8k_earth_daymap.jpg`, `2k_earth_nightmap.jpg`, `2k_earth_clouds.jpg`, `2k_sun.jpg`) into `/public/models/` and `/public/textures/`. Document every asset's origin, author, license, format, and file size in `docs/ASSET-CREDITS.md` and `/about`. Intercept broken relative `.tga` texture paths inside `Terra.glb` using `GLTFLoader`'s `LoadingManager.setURLModifier` so 3D rendering produces zero console 404s.

### Prompt 18 — Custom GLSL 8K Day/Night Shader, Clouds & Solar Corona
> Build `PhotorealisticEarth` and `SolarCoronaSun` inside `src/components/earth/SpaceScene3D.tsx` using React Three Fiber and custom GLSL shaders. Compute the live UTC subsolar vector from current UTC time so `8k_earth_daymap.jpg` illuminates the sunlit hemisphere while `2k_earth_nightmap.jpg` glows with city lights on the night hemisphere across a smooth twilight terminator. Layer an independent rotating `2k_earth_clouds.jpg` shell, Fresnel atmospheric rim scattering, and live 3D OVATION auroral oval particles.

### Prompt 19 — Google-Earth Surface Zoom, Geo-Labels & Reverse Geocoding
> Upgrade `SpaceScene3D.tsx` into an interactive surface-zoom observatory (`minDistance = 1.18`) with distance-adaptive `OrbitControls` damping (`GoogleEarthCameraRig`) and bow-shock particle deflection around Earth's dayside magnetopause. Add `GlobeGeoLabels` (`src/lib/scientific/geo-labels.ts`) rendering front-hemisphere-culled Country, State/Region, and City labels gated by camera distance. Implement `GET /api/geocode` (`src/app/api/geocode/route.ts`) using cached OpenStreetMap Nominatim reverse-geocoding so clicking anywhere on Earth flies the camera there and displays the local **City, State, Country** and space-weather conditions in the HUD.

### Prompt 20 — Advanced Space-Weather Academy, Sandbox & Gov Courses
> Upgrade `/learning` (`src/app/learning/page.tsx`) into an Advanced Space-Weather Academy featuring 6 tiered physics modules (`Foundation`, `Intermediate`, `Advanced`) with equations and operational impacts, a 4-parameter physics sandbox (`Solar Wind Speed`, `Proton Density`, `IMF Bz`, `Flare Class`) with `Load Live Telemetry` and storm presets, a searchable A–Z glossary paired with `?` KPI hover tooltips (`GlossaryTooltip`), a 5-question scored quiz, and a filterable directory of verified free materials and government-certified courses (ISRO–IIRS, SWAYAM/NPTEL, NOAA COMET MetEd, NASA ARSET).

---

## Phase 6 — Reporting, Observability & Automated Verification

### Prompt 21 — Chart-Embedded `jsPDF` Intelligence Reports
> Build `PdfExportButton` (`src/components/shared/PdfExportButton.tsx`) using `jsPDF`. Serialize active `.recharts-wrapper svg` charts from the DOM onto high-DPI offscreen `<canvas>` elements and embed them as PNGs alongside the executive headline, live observed telemetry, deterministic 6-domain impact matrix, AI synthesis, limitations, and official source URLs.

### Prompt 22 — Serverless-Proof Shareable Report Tokens
> Implement hybrid persistence in `src/lib/database/report-store.ts` supporting both local `.solar-sentinel-data/*.json` storage and stateless compressed URL tokens (`encodeCompactReportToken` / `decodeCompactReportToken` using `zlib.deflateRawSync` + `base64url`). Update `POST /api/reports/generate`, `GET /api/reports/[id]`, and `/reports` so copied share URLs (`?id=RPT-...&r=<token>`) reconstruct archived reports cleanly even across serverless cold starts.

### Prompt 23 — Live Data Health Monitor, Global Search & Preferences
> Build `/data-health` (`src/app/data-health/page.tsx`) displaying live upstream availability, latency, cache age, record counts, and timestamps across all 14 NOAA, NASA DONKI, and Gemini services. Implement `/search` (`src/app/search/page.tsx`) for cross-filtering flares, CMEs, and official alerts, and `/settings` (`src/app/settings/page.tsx`) for persisted alert categories, Kp/X-ray thresholds, and opt-in browser notifications.

### Prompt 24 — Automated Verification Suite & Vercel Deployment Readiness
> Create `tests/scientific.test.ts` using `node:test` and `tsx` covering Kp/X-ray/proton thresholds, UTC normalization, header-strict alert parsing, L1 shock coupling onset, missing-data safety, Zod AI schema validation, mocked-fetch NOAA Kp & D-RAP lat/lon grid parsing, and serverless report token round-trips. Configure `.gitignore` (tracking `.env.example` while ignoring `.env.local` and `.solar-sentinel-data/`) and verify `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build`, and live headless browser checks pass with zero console or network errors.
