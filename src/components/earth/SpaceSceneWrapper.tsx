"use client";

import dynamic from "next/dynamic";
import { LoadingPanel } from "@/components/shared/UiPrimitives";
import type { SceneMode } from "@/components/earth/SpaceScene3D";

import type { AuroraForecast } from "@/types/space-weather";

const DynamicSpaceScene = dynamic(() => import("@/components/earth/SpaceScene3D"), {
  ssr: false,
  loading: () => <LoadingPanel label="Loading 8K Earth & NASA 3D WebGL observatory..." />,
});

export function SpaceSceneWrapper(props: {
  mode?: SceneMode;
  kp?: number | null;
  solarWindSpeed?: number | null;
  bz?: number | null;
  flareClass?: string | null;
  aurora?: AuroraForecast | null;
  compact?: boolean;
}) {
  return <DynamicSpaceScene {...props} />;
}
