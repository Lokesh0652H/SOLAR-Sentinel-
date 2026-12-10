"use client";

import Link from "next/link";
import { SpaceSceneWrapper } from "@/components/earth/SpaceSceneWrapper";
import { ErrorPanel, LoadingPanel, PanelHeader } from "@/components/shared/UiPrimitives";
import { useSpaceWeatherSnapshot } from "@/hooks/useSpaceWeather";

export default function EarthIntelligencePage() {
  const { snapshot, loading, error, refresh } = useSpaceWeatherSnapshot();

  if (loading) return <LoadingPanel label="Loading NASA 3D Earth, Sun & Terra assets..." />;
  if (error || !snapshot) return <ErrorPanel message={error ?? "Unavailable"} onRetry={refresh} />;

  const { current } = snapshot;

  return (
    <div className="space-y-6">
      <div className="sentinel-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#4D6656]">
            Module C · Interactive 3D Planetary Intelligence
          </div>
          <h1 className="text-2xl font-semibold text-[#161817] mt-1">
            NASA 3D Earth, Sun, Magnetosphere & Satellite Orbit Lab
          </h1>
        </div>
        <Link
          href="/about"
          className="text-xs font-mono text-[#4D6656] hover:underline"
        >
          Inspect NASA Asset Licenses & Credits →
        </Link>
      </div>

      <SpaceSceneWrapper
        mode="earth-magnetosphere"
        kp={current.kp?.kp}
        solarWindSpeed={current.solarWind?.speedKmS}
        bz={current.magField?.bz}
        flareClass={current.xrayFlux?.flareClass}
        aurora={snapshot.aurora}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="sentinel-panel p-5">
          <PanelHeader
            eyebrow="Reusable Open-Source Scientific Assets"
            title="Integrated NASA GLB Models"
            source="NASA Science 3D Resources"
          />
          <ul className="space-y-2 text-xs text-[#686D66]">
            <li>
              <strong className="text-[#161817] font-mono">Earth_1_12756.glb</strong> — Official NASA/JPL-Caltech 3D Earth model (auto-scaled to scene coordinates).
            </li>
            <li>
              <strong className="text-[#161817] font-mono">Sun_1_1391000.glb</strong> — Official NASA 3D Solar body model paired with live GOES flare annotations.
            </li>
            <li>
              <strong className="text-[#161817] font-mono">Terra.glb</strong> — Official NASA Terra spacecraft rendered in an illustrative polar LEO orbital track.
            </li>
          </ul>
        </div>

        <div className="sentinel-panel p-5">
          <PanelHeader
            eyebrow="Scientific Integrity Boundary"
            title="Illustrative Visualization vs. Physics Model"
            source="Solar Sentinel Methodology"
          />
          <p className="text-xs text-[#686D66] leading-relaxed">
            The 3D Sun-to-Earth particle flow, dipolar magnetosphere field lines, and Terra orbital path provide intuitive spatial context driven conceptually by live NOAA Kp, solar wind speed, and IMF Bz measurements. They are explicitly labeled as illustrative animations and are not a substitute for 3D MHD simulations such as NOAA WSA-Enlil or SWMF Geospace.
          </p>
        </div>
      </div>
    </div>
  );
}
