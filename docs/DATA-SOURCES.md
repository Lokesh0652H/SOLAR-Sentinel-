# SOLAR SENTINEL — Verified Live Data Sources

All endpoints below were verified live during development:

| Feed | Provider | Verified Endpoint | Update Cadence / Cache TTL |
| :--- | :--- | :--- | :--- |
| Planetary Kp (Observed) | NOAA SWPC | `https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json` | 180s cache |
| Planetary Kp (3-Day Forecast) | NOAA SWPC | `https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json` | 300s cache |
| RTSW Solar Wind Plasma (1-min) | NOAA SWPC | `https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json` | 60s cache |
| RTSW Interplanetary Mag Field (1-min) | NOAA SWPC | `https://services.swpc.noaa.gov/json/rtsw/rtsw_mag_1m.json` | 60s cache |
| GOES Primary X-Ray Flux (7-Day) | NOAA SWPC | `https://services.swpc.noaa.gov/json/goes/primary/xrays-7-day.json` | 120s cache |
| GOES X-Ray Flare Events (7-Day) | NOAA SWPC | `https://services.swpc.noaa.gov/json/goes/primary/xray-flares-7-day.json` | 180s cache |
| GOES Integral Proton Flux (7-Day) | NOAA SWPC | `https://services.swpc.noaa.gov/json/goes/primary/integral-protons-7-day.json` | 180s cache |
| Official Alerts & Warnings | NOAA SWPC | `https://services.swpc.noaa.gov/products/alerts.json` | 90s cache |
| NOAA R/S/G Scales | NOAA SWPC | `https://services.swpc.noaa.gov/products/noaa-scales.json` | 180s cache |
| OVATION Aurora Latest | NOAA SWPC | `https://services.swpc.noaa.gov/json/ovation_aurora_latest.json` | 300s cache |
| WSA-Enlil Time Series | NOAA SWPC | `https://services.swpc.noaa.gov/json/enlil_time_series.json` | 300s cache |
| D-RAP Global Frequencies | NOAA SWPC | `https://services.swpc.noaa.gov/text/drap_global_frequencies.txt` | 180s cache |
| DONKI CME Catalog (14-Day) | NASA CCMC | `https://api.nasa.gov/DONKI/CME` | 600s cache |
