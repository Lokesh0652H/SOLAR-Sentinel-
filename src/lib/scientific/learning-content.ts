/**
 * Static curriculum modules, verified government courses, and physics quiz
 * items for Solar Sentinel's Space-Weather Academy (`/learning`).
 */

export interface AcademyTopic {
  id: string;
  level: "Foundation" | "Intermediate" | "Advanced";
  title: string;
  summary: string;
  formula: string;
  impact: string;
}

export interface CourseResource {
  title: string;
  provider: string;
  category: "ISRO / India Gov" | "NASA / NOAA (US Gov)" | "Free Reference";
  cost: string;
  certificate: string;
  description: string;
  url: string;
}

export interface AcademyQuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export const TOPICS: AcademyTopic[] = [
  {
    id: "flares",
    level: "Foundation",
    title: "Solar Flares & X-Ray Radiative Transfer",
    summary:
      "Sudden magnetic reconnection in active sunspot regions releases electromagnetic radiation across EUV and X-ray bands. Classified logarithmically from A, B, C, M to X using GOES 0.1–0.8 nm flux.",
    formula: "10⁻⁵ W/m² = M1 (R1) · 10⁻⁴ W/m² = X1 (R3) · 10⁻³ W/m² = X10 (R4)",
    impact:
      "X-ray photons reach Earth in ~8.3 minutes, photo-ionizing the sunlit D-region (60–90 km altitude) and attenuating HF radio via electron-neutral collisions.",
  },
  {
    id: "cmes",
    level: "Intermediate",
    title: "Coronal Mass Ejections (CMEs) & WSA-Enlil",
    summary:
      "Billion-ton magnetized plasma clouds ejected at 300 to >2,500 km/s. Coronagraphs (SOHO LASCO, ISRO Aditya-L1 VELC) measure angular width and plane-of-sky speed to initialize 3D MHD models like WSA-Enlil.",
    formula: "Ballistic Transit Time ≈ 1.496×10⁸ km / V_cme (typically 18–96 hours)",
    impact:
      "Earth-directed halo CMEs carrying southward Bz compress the magnetopause and drive multi-day geomagnetic storms.",
  },
  {
    id: "coupling",
    level: "Advanced",
    title: "Solar Wind–Magnetosphere Coupling (IMF Bz & Dynamic Pressure)",
    summary:
      "Energy transfer at the dayside magnetopause depends on solar wind velocity V, proton density n (ram pressure P = 1.67×10⁻⁶ · n · V² nPa), and southward IMF Bz enabling Dungey-cycle reconnection.",
    formula: "P_ram (nPa) ≈ 1.6726 × 10⁻⁶ × n (cm⁻³) × V² (km/s)²",
    impact:
      "High ram pressure pushes the dayside magnetopause inward toward geosynchronous orbit (~6.6 R_E), exposing GEO satellites to magnetosheath plasma.",
  },
  {
    id: "ionosphere",
    level: "Advanced",
    title: "GNSS Scintillation & Equatorial Ionization Anomaly (India / NavIC)",
    summary:
      "Storm-time prompt penetration electric fields and traveling ionospheric disturbances create plasma density irregularities. In low-latitude regions like India (10°–20° geomagnetic lat), post-sunset Rayleigh-Taylor instability drives equatorial plasma bubbles.",
    formula: "Ionospheric Group Delay ∝ TEC / f² (Dual-frequency L1/L5 mitigates first-order error)",
    impact:
      "Single-frequency GPS/GNSS receivers can experience phase scintillation, cycle slips, or ranging degradation.",
  },
  {
    id: "gic",
    level: "Advanced",
    title: "Geomagnetically Induced Currents (GICs) & dB/dt",
    summary:
      "Rapidly changing auroral electrojet currents induce horizontal geoelectric fields across resistive bedrock (Faraday's law), driving quasi-DC currents through grounded high-voltage transformer neutrals.",
    formula: "Induced EMF ∝ −dB/dt · Effective Loop Area & Ground Conductivity",
    impact:
      "High-latitude grids experience half-cycle transformer saturation and reactive power swings during G3–G5 storms.",
  },
  {
    id: "aurora",
    level: "Foundation",
    title: "Kp Index, OVATION Oval & Auroral Precipitation",
    summary:
      "Planetary Kp (0–9, 3-hour cadence) summarizes global horizontal magnetic disturbance. OVATION models diffuse and discrete electron precipitation energy flux to estimate 30–90 min auroral oval visibility.",
    formula: "Equatorial Aurora Edge ≈ 67° − 2.5° × Kp (approximate geomagnetic latitude)",
    impact:
      "During Kp 5–7 storms, auroral ovals expand equatorward to 50°–55° geomagnetic latitude under clear, dark skies.",
  },
];

export const CERTIFIED_COURSES_AND_RESOURCES: CourseResource[] = [
  {
    title: "ISRO–IIRS Distance Learning / Outreach Programme",
    provider: "ISRO / Indian Institute of Remote Sensing (Govt. of India)",
    category: "ISRO / India Gov",
    cost: "Free",
    certificate: "Official ISRO–IIRS Digital Certificate (70%+ attendance / quiz)",
    description:
      "Live & interactive certificate courses and workshops on Space Science, Atmospheric Studies, Remote Sensing, and Earth Observation.",
    url: "https://dlp.iirs.gov.in",
  },
  {
    title: "ISRO–IIRS Self-Paced E-Learning Portal",
    provider: "ISRO / IIRS",
    category: "ISRO / India Gov",
    cost: "Free",
    certificate: "ISRO–IIRS Completion Certificate",
    description:
      "Self-paced MOOCs covering satellite data processing, atmospheric physics, and space-based Earth/solar monitoring.",
    url: "https://elearning.iirs.gov.in",
  },
  {
    title: "ISRO Antriksh Jigyasa — Space Science Portal",
    provider: "ISRO / IIRS",
    category: "ISRO / India Gov",
    cost: "Free",
    certificate: "Open Access / Activity Participation",
    description:
      "Official ISRO student learning portal with curated modules on space missions, Aditya-L1 heliophysics, and orbital science.",
    url: "https://jigyasa.iirs.gov.in",
  },
  {
    title: "SWAYAM / NPTEL — Space & Atmospheric Physics MOOCs",
    provider: "Ministry of Education, Govt. of India",
    category: "ISRO / India Gov",
    cost: "Free to Audit (Optional Proctored Exam Fee)",
    certificate: "Govt. of India / IIT Verified Certificate",
    description:
      "University-level courses from IITs/IISc covering plasma physics, astrophysics, solar-terrestrial physics, and satellite communications.",
    url: "https://swayam.gov.in/",
  },
  {
    title: "NOAA / COMET MetEd — Space Weather Training Modules",
    provider: "NOAA / UCAR COMET Program",
    category: "NASA / NOAA (US Gov)",
    cost: "Free",
    certificate: "COMET MetEd Completion Certificate (Free Account)",
    description:
      "Over 1,000 free scientific modules including dedicated Space Weather, Solar Flares, Geomagnetic Storms, and Aviation Space Weather courses.",
    url: "https://www.meted.ucar.edu/",
  },
  {
    title: "NASA Earthdata ARSET — Applied Remote Sensing Trainings",
    provider: "NASA Applied Sciences",
    category: "NASA / NOAA (US Gov)",
    cost: "Free",
    certificate: "NASA ARSET Certificate of Completion",
    description:
      "Free self-paced and live webinar trainings on NASA satellite observations, data access, and scientific analysis.",
    url: "https://www.earthdata.nasa.gov/learn/trainings",
  },
  {
    title: "NOAA SWPC Space Weather Phenomena & Scales",
    provider: "NOAA Space Weather Prediction Center",
    category: "Free Reference",
    cost: "Free",
    certificate: "Official Technical Reference",
    description:
      "Authoritative documentation on R, S, and G scales, D-RAP absorption, OVATION aurora modeling, and solar flare classes.",
    url: "https://www.swpc.noaa.gov/phenomena",
  },
  {
    title: "NASA Science — Heliophysics & Space Weather",
    provider: "NASA Science Mission Directorate",
    category: "Free Reference",
    cost: "Free",
    certificate: "Open Educational Resource",
    description:
      "Interactive mission guides covering Parker Solar Probe, SDO, SOHO, and solar-terrestrial magnetic reconnection.",
    url: "https://science.nasa.gov/heliophysics/",
  },
];

export const QUIZ: AcademyQuizQuestion[] = [
  {
    q: "Which IMF orientation most strongly drives geomagnetic storm coupling at Earth?",
    options: ["Northward (+Bz)", "Southward (-Bz)", "Zero Bx"],
    answer: 1,
    explain: "Southward (-Bz) IMF opposes Earth's northward dayside magnetic field, enabling magnetic reconnection.",
  },
  {
    q: "How quickly do X-rays from a solar flare reach Earth's sunlit ionosphere?",
    options: ["~8.3 minutes (speed of light)", "~2 to 3 days", "~6 hours"],
    answer: 0,
    explain: "X-rays travel at light speed (~8.3 minutes across 1 AU), whereas CMEs take 1–4 days.",
  },
  {
    q: "What NOAA Geomagnetic Scale level corresponds to Planetary Kp = 7?",
    options: ["G1 Minor", "G3 Strong", "G5 Extreme"],
    answer: 1,
    explain: "NOAA maps Kp 5 → G1, Kp 6 → G2, Kp 7 → G3 Strong, Kp 8 → G4, and Kp 9 → G5.",
  },
  {
    q: "Why does ISRO's Aditya-L1 sit at the Sun–Earth L1 Lagrange point (~1.5M km sunward)?",
    options: [
      "To avoid Earth's shadow and give ~15–60 min advance warning of solar wind/CMEs",
      "To orbit lower than the ISS for atmospheric drag studies",
      "To stay permanently behind the Moon",
    ],
    answer: 0,
    explain: "L1 provides an uninterrupted view of the Sun and measures incoming solar wind plasma/IMF before it hits Earth.",
  },
  {
    q: "Which physical quantity drives Geomagnetically Induced Currents (GICs) in power transformers?",
    options: [
      "Rapid time-variation of the geomagnetic field (dB/dt)",
      "Visible sunlight brightness at noon",
      "Tropospheric wind speed",
    ],
    answer: 0,
    explain: "By Faraday's law, rapid magnetic field fluctuations (dB/dt) induce geoelectric fields in long grounded conductors.",
  },
];
