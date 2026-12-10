"use client";

import { Award, BookOpen, ExternalLink, RotateCcw, Sparkles } from "lucide-react";
import { useState } from "react";
import { GLOSSARY_ENTRIES } from "@/components/shared/GlossaryTerm";
import { HubTabs, PLATFORM_HUB_TABS } from "@/components/shared/HubTabs";
import { PanelHeader, SeverityBadge } from "@/components/shared/UiPrimitives";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";
import { classifyKpIndex, computeL1CouplingIndex } from "@/lib/scientific/thresholds";

const TOPICS = [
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

interface CourseResource {
  title: string;
  provider: string;
  category: "ISRO / India Gov" | "NASA / NOAA (US Gov)" | "Free Reference";
  cost: string;
  certificate: string;
  description: string;
  url: string;
}

const CERTIFIED_COURSES_AND_RESOURCES: CourseResource[] = [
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

const QUIZ = [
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

export default function LearningCenterPage() {
  const { snapshot } = useSpaceWeatherSnapshot();
  const [selectedId, setSelectedId] = useState(TOPICS[0].id);
  const [glossaryQuery, setGlossaryQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState<"All" | CourseResource["category"]>("All");
  const [simSpeed, setSimSpeed] = useState(520);
  const [simDensity, setSimDensity] = useState(6.0);
  const [simBz, setSimBz] = useState(-8);
  const [simFlare, setSimFlare] = useState<"B" | "C" | "M" | "X">("C");
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});

  const selected = TOPICS.find((t) => t.id === selectedId) ?? TOPICS[0];

  const loadLiveIntoSim = () => {
    if (!snapshot) return;
    setSimSpeed(Math.round(snapshot.current.solarWind?.speedKmS ?? 420));
    setSimDensity(Number((snapshot.current.solarWind?.densityPerCm3 ?? 4).toFixed(1)));
    setSimBz(Math.round(snapshot.current.magField?.bz ?? 0));
    const fc = snapshot.current.xrayFlux?.flareClass?.[0];
    if (fc === "B" || fc === "C" || fc === "M" || fc === "X") setSimFlare(fc);
  };

  const ramPressureNPa = Number((1.6726e-6 * simDensity * simSpeed * simSpeed).toFixed(2));
  const l1Coupling = computeL1CouplingIndex(simSpeed, simBz);
  const conceptualKp = Math.min(
    9,
    Math.max(0.5, Number(((simSpeed - 280) / 145 + Math.max(0, -simBz) * 0.24 + ramPressureNPa * 0.08).toFixed(1)))
  );
  const simClass = classifyKpIndex(conceptualKp);
  const auroraEdgeLat = Math.max(40, Math.round(67 - 2.5 * conceptualKp));
  const l1LeadMinutes = Math.round(1_500_000 / simSpeed / 60);

  const correctCount = QUIZ.reduce(
    (acc, item, idx) => (quizAnswers[idx] === item.answer ? acc + 1 : acc),
    0
  );

  const visibleCourses =
    courseFilter === "All"
      ? CERTIFIED_COURSES_AND_RESOURCES
      : CERTIFIED_COURSES_AND_RESOURCES.filter((c) => c.category === courseFilter);

  return (
    <div className="space-y-6">
      <HubTabs tabs={PLATFORM_HUB_TABS} />

      <div className="sentinel-panel p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
            Feature 35 · Advanced Space-Weather Academy & Certification Hub
          </div>
          <h1 className="text-2xl font-semibold text-[#161817] mt-1">
            Interactive Physics Lab, Free Materials & Certified Government Courses
          </h1>
          <p className="text-xs text-[#686D66] mt-1">
            Master heliophysics from fundamentals to GIC/GNSS physics, test live solar-wind scenarios, and enroll in free ISRO, NASA, NOAA, and Govt. of India certified programs.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-[#4D6656]">
          <BookOpen className="w-4 h-4" />
          <span>{TOPICS.length} Physics Modules · {CERTIFIED_COURSES_AND_RESOURCES.length} Official Resources</span>
        </div>
      </div>

      {/* Topic Selector + Deep Physics Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 sentinel-panel p-4 space-y-1.5">
          {TOPICS.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedId(t.id)}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                selectedId === t.id
                  ? "bg-[#4D6656] text-white"
                  : "bg-[#F7F7F4] text-[#161817] hover:bg-[#EFEFE9]"
              }`}
            >
              <span className="font-medium">{t.title}</span>
              <span
                className={`text-[9px] font-mono uppercase px-1.5 py-0.5 rounded-full shrink-0 ${
                  selectedId === t.id ? "bg-white/20 text-white" : "bg-white text-[#4D6656]"
                }`}
              >
                {t.level}
              </span>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8 sentinel-panel p-6 space-y-4">
          <PanelHeader
            eyebrow={`${selected.level} Module`}
            title={selected.title}
            source="NOAA / NASA / ISRO Heliophysics Primer"
          />
          <p className="text-sm text-[#161817] leading-relaxed">{selected.summary}</p>
          <div className="p-3 rounded-xl bg-[#F7F7F4] border border-black/8 font-mono text-xs text-[#4D6656]">
            KEY RELATIONSHIP: {selected.formula}
          </div>
          <div className="sentinel-sandstone-card p-4 text-xs text-[#161817] leading-relaxed">
            <span className="font-mono uppercase text-[#8C6223] block mb-1">Near-Earth Operational Impact</span>
            {selected.impact}
          </div>
        </div>
      </div>

      {/* Advanced Multi-Parameter Physics Sandbox */}
      <div className="sentinel-panel p-5 space-y-4">
        <PanelHeader
          eyebrow="Advanced Concept Sandbox (Educational Physics Model)"
          title="Experiment: Solar Wind Pressure, L1 Coupling & Aurora Reach"
          source="Conceptual Teaching Sandbox (Not an Official Forecast)"
          rightSlot={
            <div className="flex flex-wrap items-center gap-2">
              {snapshot && (
                <button
                  onClick={loadLiveIntoSim}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141614] text-white text-[11px] font-mono cursor-pointer hover:bg-[#4D6656]"
                >
                  <Sparkles className="w-3 h-3 text-[#F4F0E6]" />
                  Load Live Telemetry
                </button>
              )}
              <SeverityBadge level={simClass.severity} label={`${simClass.noaaScale} · Kp ~${conceptualKp}`} />
            </div>
          }
        />

        {/* Scenario Presets */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="text-[#686D66]">PRESETS:</span>
          <button
            onClick={() => { setSimSpeed(360); setSimDensity(3.2); setSimBz(2); setSimFlare("B"); }}
            className="px-2.5 py-1 rounded-full bg-[#F7F7F4] border border-black/10 text-[#161817] cursor-pointer hover:bg-[#EFEFE9]"
          >
            Quiet Ambient
          </button>
          <button
            onClick={() => { setSimSpeed(620); setSimDensity(11); setSimBz(-10); setSimFlare("M"); }}
            className="px-2.5 py-1 rounded-full bg-[#F8F0DC] border border-[#8C6223]/25 text-[#8C6223] cursor-pointer"
          >
            G2 Moderate CME
          </button>
          <button
            onClick={() => { setSimSpeed(1150); setSimDensity(24); setSimBz(-24); setSimFlare("X"); }}
            className="px-2.5 py-1 rounded-full bg-[#FADCD9] border border-[#9E2F26]/25 text-[#9E2F26] cursor-pointer"
          >
            Extreme G5 Superstorm
          </button>
          <button
            onClick={() => { setSimSpeed(520); setSimDensity(6); setSimBz(-8); setSimFlare("C"); }}
            title="Reset"
            className="p-1.5 rounded-full bg-[#F7F7F4] border border-black/10 text-[#686D66] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3.5 text-xs font-mono">
            <div>
              <div className="flex justify-between text-[#686D66] mb-1">
                <span>Solar Wind Speed</span>
                <span className="text-[#4D6656]">{simSpeed} km/s</span>
              </div>
              <input
                type="range"
                min={300}
                max={1400}
                step={20}
                value={simSpeed}
                onChange={(e) => setSimSpeed(Number(e.target.value))}
                className="w-full accent-[#4D6656]"
              />
            </div>
            <div>
              <div className="flex justify-between text-[#686D66] mb-1">
                <span>Proton Density</span>
                <span className="text-[#4D6656]">{simDensity} p/cm³</span>
              </div>
              <input
                type="range"
                min={1}
                max={35}
                step={0.5}
                value={simDensity}
                onChange={(e) => setSimDensity(Number(e.target.value))}
                className="w-full accent-[#4D6656]"
              />
            </div>
            <div>
              <div className="flex justify-between text-[#686D66] mb-1">
                <span>IMF Bz Component (Southward &lt; 0)</span>
                <span className="text-[#B4643E]">{simBz} nT</span>
              </div>
              <input
                type="range"
                min={-30}
                max={12}
                step={1}
                value={simBz}
                onChange={(e) => setSimBz(Number(e.target.value))}
                className="w-full accent-[#B4643E]"
              />
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-[#686D66]">GOES Flare Class:</span>
              <div className="flex gap-1.5">
                {(["B", "C", "M", "X"] as const).map((cls) => (
                  <button
                    key={cls}
                    onClick={() => setSimFlare(cls)}
                    className={`px-3 py-1 rounded-full cursor-pointer ${
                      simFlare === cls ? "bg-[#141614] text-white" : "bg-[#F7F7F4] text-[#686D66]"
                    }`}
                  >
                    {cls}-Class
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            <div className="sentinel-elevated p-3.5">
              <div className="text-[#686D66] text-[10px]">DYNAMIC RAM PRESSURE</div>
              <div className="text-xl font-semibold text-[#161817] mt-1">{ramPressureNPa} nPa</div>
              <div className="text-[11px] text-[#4D6656] mt-0.5">
                {ramPressureNPa >= 8 ? "Strong magnetopause compression" : "Nominal dayside boundary"}
              </div>
            </div>
            <div className="sentinel-elevated p-3.5">
              <div className="text-[#686D66] text-[10px]">L1 → EARTH LEAD TIME</div>
              <div className="text-xl font-semibold text-[#161817] mt-1">~{l1LeadMinutes} min</div>
              <div className="text-[11px] text-[#4D6656] mt-0.5">{l1Coupling.label.slice(0, 32)}</div>
            </div>
            <div className="sentinel-elevated p-3.5">
              <div className="text-[#686D66] text-[10px]">AURORA EQUATORWARD EDGE</div>
              <div className="text-xl font-semibold text-[#161817] mt-1">~{auroraEdgeLat}° mag lat</div>
              <div className="text-[11px] text-[#686D66] mt-0.5">{simClass.classification}</div>
            </div>
            <div className="sentinel-elevated p-3.5">
              <div className="text-[#686D66] text-[10px]">SUNLIT HF RADIO (FLARE)</div>
              <div className="text-xl font-semibold text-[#9E5C1E] mt-1">
                {simFlare === "X" ? "R3–R5 Blackout" : simFlare === "M" ? "R1–R2 Minor" : "R0 Nominal"}
              </div>
              <div className="text-[11px] text-[#686D66] mt-0.5">8.3 min radiative onset</div>
            </div>
          </div>
        </div>
      </div>

      {/* Free Learning Materials & Government-Certified Courses */}
      <div className="sentinel-panel p-5 space-y-4">
        <PanelHeader
          eyebrow="Official Free Courses & Government Certifications"
          title="ISRO, NASA, NOAA & Govt. of India Certified Space-Weather Programs"
          rightSlot={
            <div className="flex flex-wrap gap-1.5">
              {(["All", "ISRO / India Gov", "NASA / NOAA (US Gov)", "Free Reference"] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCourseFilter(cat)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer ${
                    courseFilter === cat
                      ? "bg-[#141614] text-white"
                      : "bg-[#F7F7F4] text-[#686D66] hover:text-[#161817]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleCourses.map((course) => (
            <a
              key={course.title}
              href={course.url}
              target="_blank"
              rel="noreferrer"
              className="sentinel-elevated p-4 hover:border-[#4D6656]/40 hover:bg-white transition-all flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E6F0E9] text-[#2F5D43]">
                    {course.category}
                  </span>
                  <span className="text-[10px] font-mono text-[#8C6223]">{course.cost}</span>
                </div>
                <div className="text-sm font-semibold text-[#161817] flex items-center justify-between gap-2">
                  <span>{course.title}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#4D6656] shrink-0" />
                </div>
                <div className="text-[11px] font-mono text-[#4D6656] mt-0.5">{course.provider}</div>
                <p className="text-xs text-[#686D66] mt-2 leading-relaxed">{course.description}</p>
              </div>
              <div className="pt-2 border-t border-black/6 flex items-center gap-1.5 text-[11px] font-mono text-[#161817]">
                <Award className="w-3.5 h-3.5 text-[#8C6223] shrink-0" />
                <span>{course.certificate}</span>
              </div>
            </a>
          ))}
        </div>
      </div>

      {/* Searchable Space-Weather Glossary */}
      <div className="sentinel-panel p-5 space-y-4">
        <PanelHeader
          eyebrow="Plain-Language Reference"
          title="Searchable Space-Weather Glossary"
          rightSlot={
            <input
              type="search"
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="Filter terms (Kp, Bz, CME, pfu...)"
              className="px-3 py-1.5 rounded-full bg-[#F7F7F4] border border-black/10 text-xs text-[#161817] focus:outline-none focus:border-[#4D6656]"
            />
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {GLOSSARY_ENTRIES.filter((g) => {
            const q = glossaryQuery.trim().toLowerCase();
            if (!q) return true;
            return g.term.toLowerCase().includes(q) || g.plainEnglish.toLowerCase().includes(q);
          }).map((g) => (
            <div key={g.id} className="sentinel-elevated p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#161817]">{g.term}</span>
                {g.unit && <span className="text-[10px] font-mono text-[#4D6656]">{g.unit}</span>}
              </div>
              <p className="text-xs text-[#686D66] mt-1 leading-relaxed">{g.plainEnglish}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Expanded 5-Question Knowledge Check */}
      <div className="sentinel-panel p-5">
        <PanelHeader
          eyebrow="Self-Check Assessment"
          title="Space-Weather Readiness Quiz"
          rightSlot={
            <span className="px-3 py-1 rounded-full bg-[#E6F0E9] text-[#2F5D43] text-xs font-mono">
              Score: {correctCount} / {QUIZ.length}
            </span>
          }
        />
        <div className="space-y-4">
          {QUIZ.map((item, qi) => (
            <div key={qi} className="sentinel-elevated p-4 space-y-2">
              <div className="text-sm text-[#161817] font-medium">
                {qi + 1}. {item.q}
              </div>
              <div className="flex flex-wrap gap-2">
                {item.options.map((opt, oi) => {
                  const chosen = quizAnswers[qi] === oi;
                  const isRight = oi === item.answer;
                  return (
                    <button
                      key={oi}
                      onClick={() => setQuizAnswers((p) => ({ ...p, [qi]: oi }))}
                      className={`px-3 py-1.5 rounded-full text-xs font-mono cursor-pointer border ${
                        chosen
                          ? isRight
                            ? "bg-[#4D6656] text-white border-[#4D6656]"
                            : "bg-[#FADCD9] border-[#B84339] text-[#9E2F26]"
                          : "bg-white border-black/10 text-[#686D66] hover:text-[#161817]"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quizAnswers[qi] !== undefined && (
                <div className="text-xs text-[#4D6656] font-mono pt-1">{item.explain}</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
