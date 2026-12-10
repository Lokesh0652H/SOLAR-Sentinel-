# SOLAR SENTINEL — Scientific Methodology

## 1. Classification Standards
- **Geomagnetic G-Scale (Planetary Kp)**:
  - `Kp < 4`: Quiet / Unsettled (`G0`)
  - `Kp 4`: Active (`G0 Active`)
  - `Kp 5`: Minor Storm (`G1`)
  - `Kp 6`: Moderate Storm (`G2`)
  - `Kp 7`: Strong Storm (`G3`)
  - `Kp 8`: Severe Storm (`G4`)
  - `Kp 9`: Extreme Storm (`G5`)
- **Solar Flare X-Ray Classification (GOES 0.1–0.8 nm)**:
  - `A`: `< 10⁻⁷ W/m²`, `B`: `10⁻⁷ – <10⁻⁶`, `C`: `10⁻⁶ – <10⁻⁵`, `M`: `10⁻⁵ – <10⁻⁴` (`R1–R2`), `X`: `≥ 10⁻⁴ W/m²` (`R3–R5`).
- **Solar Radiation S-Scale (GOES ≥10 MeV Proton Flux)**:
  - `S1 ≥ 10 pfu`, `S2 ≥ 100 pfu`, `S3 ≥ 1,000 pfu`, `S4 ≥ 10,000 pfu`, `S5 ≥ 100,000 pfu`.

## 2. Scientific Integrity Safeguards
1. **Observations vs. Forecasts**: Observed Kp and GOES fluxes are always displayed independently from NOAA 3-day forecasts, OVATION models, and WSA-Enlil runs.
2. **Illustrative 3D Animations**: 3D Sun-to-Earth solar wind particles, dipolar magnetosphere lines, and NASA Terra satellite paths are conceptual visualizations and explicitly labeled as non-MHD illustrations.
3. **Missing Data Handling**: When an upstream feed returns an error or missing values, the corresponding impact domain reports `unavailable` or degraded confidence rather than falsely reporting quiet/zero risk.
4. **No Overclaiming**: Assessments explain *potential technological sensitivity* (e.g., GNSS scintillation, HF D-region absorption, dielectric charging, high-latitude GICs) rather than asserting confirmed local infrastructure failures.
