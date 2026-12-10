# SOLAR SENTINEL — API Documentation

## GET Endpoints
- `GET /api/space-weather` — Full normalized `SpaceWeatherSnapshot` (live NOAA/NASA telemetry, 6-domain impacts, health, alerts).
- `GET /api/solar` — Solar wind plasma, IMF magnetic field, GOES X-ray flux, flare events, and proton flux.
- `GET /api/solar/events` — Combined GOES flares, NASA DONKI CMEs, official alerts, and chronological timeline.
- `GET /api/cme` — NASA DONKI CME catalog + NOAA WSA-Enlil time series.
- `GET /api/alerts` — Deduplicated official NOAA SWPC alert archive + R/S/G scale outlook.
- `GET /api/forecast` — Observed Kp, 3-day Kp forecast, WSA-Enlil time series, and DONKI Enlil runs.
- `GET /api/aurora` — Latest NOAA OVATION auroral oval forecast + peak Kp context.
- `GET /api/impacts` — Six-domain deterministic `ImpactAssessment[]` matrix.
- `GET /api/history?hours=24|72|168` — Time-window filtered telemetry for historical comparison.
- `GET /api/data-health` — Per-feed status, latency, cache age, source timestamp, and Gemini readiness.
- `GET /api/reports/generate` — Lists persisted shareable intelligence reports.
- `GET /api/reports/[id]` — Retrieves a single persisted shareable report (`RPT-...`).

## POST Endpoints
- `POST /api/ai/analyze` — Runs evidence-grounded analysis (`{ focus: "overview" | "event" | "comparison" | "impact", eventId?, eventType?, customPromptContext? }`).
- `POST /api/ai/chat` — Grounded Copilot Q&A (`{ question, history? }`).
- `POST /api/ai/briefing` — Executive morning/evening/handover briefing (`{ horizon }`).
- `POST /api/reports/generate` — Snapshots current telemetry + AI synthesis into a shareable report record.
