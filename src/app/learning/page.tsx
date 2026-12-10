"use client";

import { Award, BookOpen, ExternalLink, RotateCcw, Sparkles } from "lucide-react";
import { useState } from "react";
import { GLOSSARY_ENTRIES } from "@/components/shared/GlossaryTerm";
import { HubTabs, PLATFORM_HUB_TABS } from "@/components/shared/HubTabs";
import { PanelHeader, SeverityBadge } from "@/components/shared/UiPrimitives";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";
import {
  CERTIFIED_COURSES_AND_RESOURCES,
  type CourseResource,
  QUIZ,
  TOPICS,
} from "@/lib/scientific/learning-content";
import { classifyKpIndex, computeL1CouplingIndex } from "@/lib/scientific/thresholds";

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
