"use client";

import { Html, Line, OrbitControls, Stars, useGLTF, useProgress } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { Compass, MapPin, Pause, Play, RotateCcw } from "lucide-react";
import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { GLOBE_GEO_LABELS, type GlobeGeoLabel } from "@/lib/scientific/geo-labels";
import type { AuroraForecast } from "@/types/space-weather";

export type SceneMode =
  | "sun-to-earth"
  | "earth-magnetosphere"
  | "sun-surface"
  | "satellite-orbit";

interface SpaceSceneProps {
  mode?: SceneMode;
  kp?: number | null;
  solarWindSpeed?: number | null;
  bz?: number | null;
  flareClass?: string | null;
  aurora?: AuroraForecast | null;
  compact?: boolean;
}

interface FlyToPreset {
  id: string;
  label: string;
  lat: number;
  lon: number;
  distance: number;
}

const FLY_TO_PRESETS: FlyToPreset[] = [
  { id: "global", label: "Global", lat: 20, lon: 40, distance: 3.4 },
  { id: "bengaluru", label: "Bengaluru · ISRO", lat: 12.97, lon: 77.59, distance: 1.42 },
  { id: "tromso", label: "Tromsø · Aurora", lat: 69.65, lon: 18.96, distance: 1.48 },
  { id: "kennedy", label: "Cape Canaveral", lat: 28.39, lon: -80.6, distance: 1.45 },
  { id: "tokyo", label: "Tokyo", lat: 35.68, lon: 139.69, distance: 1.45 },
  { id: "reykjavik", label: "Reykjavík", lat: 64.15, lon: -21.94, distance: 1.48 },
];

const FALLBACK_PNG_DATA_URI =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

class SceneErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/**
 * Converts geographic (lat, lon) in degrees to 3D Cartesian coordinates on a sphere of radius r.
 * Matches standard Three.js SphereGeometry equirectangular UV mapping.
 */
function latLonToVector3(lat: number, lon: number, radius = 1): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

/**
 * Converts a local 3D point on the unit sphere back to (lat, lon) in degrees.
 */
function vector3ToLatLon(vec: THREE.Vector3): { lat: number; lon: number } {
  const n = vec.clone().normalize();
  const lat = 90 - Math.acos(THREE.MathUtils.clamp(n.y, -1, 1)) * (180 / Math.PI);
  const lon = ((Math.atan2(n.z, -n.x) * (180 / Math.PI) - 180 + 540) % 360) - 180;
  return { lat: Number(lat.toFixed(2)), lon: Number(lon.toFixed(2)) };
}

/**
 * Computes real-time UTC subsolar direction in Earth's local coordinate frame.
 */
function getLiveSubsolarDirection(): THREE.Vector3 {
  const now = new Date();
  const utcHours =
    now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
  // Subsolar longitude: 12:00 UTC => 0 deg lon; each hour => -15 deg
  const subsolarLon = (12 - utcHours) * 15;
  // Approximate solar declination from day of year
  const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 0));
  const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86_400_000);
  const declination = 23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));
  return latLonToVector3(declination, subsolarLon, 1).normalize();
}

function NormalizedGlbModel({
  url,
  targetRadius,
  spinSpeed = 0.08,
  playing = true,
}: {
  url: string;
  targetRadius: number;
  spinSpeed?: number;
  playing?: boolean;
}) {
  const { scene } = useGLTF(url, false, false, (loader) => {
    loader.manager.setURLModifier((resourceUrl) =>
      /\.tga$/i.test(resourceUrl) ? FALLBACK_PNG_DATA_URI : resourceUrl
    );
  });
  const groupRef = useRef<THREE.Group>(null);

  const normalized = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = (targetRadius * 2) / maxDim;
    clone.position.sub(center);
    return { clone, scale };
  }, [scene, targetRadius]);

  useFrame((_, delta) => {
    if (playing && groupRef.current) {
      groupRef.current.rotation.y += delta * spinSpeed;
    }
  });

  return (
    <group ref={groupRef} scale={normalized.scale}>
      <primitive object={normalized.clone} />
    </group>
  );
}

/**
 * Renders front-hemisphere Country, State/Region, and City labels based on camera zoom distance.
 */
function GlobeGeoLabels({
  radius = 1,
  enabled = true,
}: {
  radius?: number;
  enabled?: boolean;
}) {
  const { camera } = useThree();
  const [visibleNames, setVisibleNames] = useState<string[]>([]);
  const lastKeyRef = useRef<string>("");

  const labelVectors = useMemo(
    () =>
      GLOBE_GEO_LABELS.map((item) => ({
        ...item,
        pos: latLonToVector3(item.lat, item.lon, radius * 1.012),
        normal: latLonToVector3(item.lat, item.lon, 1).normalize(),
      })),
    [radius]
  );

  useFrame(() => {
    if (!enabled) return;
    const dist = camera.position.length();
    const camDir = camera.position.clone().normalize();

    const next: string[] = [];
    for (const item of labelVectors) {
      if (item.normal.dot(camDir) < 0.25) continue;
      if (item.kind === "country" && dist > 4.8) continue;
      if (item.kind === "state" && dist > 2.35) continue;
      if (item.kind === "city" && dist > 2.05) continue;
      next.push(item.name);
    }
    const key = next.join("|");
    if (key !== lastKeyRef.current) {
      lastKeyRef.current = key;
      setVisibleNames(next);
    }
  });

  if (!enabled) return null;

  const visibleSet = new Set(visibleNames);
  return (
    <group>
      {labelVectors
        .filter((l) => visibleSet.has(l.name))
        .map((item: GlobeGeoLabel & { pos: THREE.Vector3 }) => (
          <Html key={item.name} center position={item.pos}>
            <div
              className={`pointer-events-none select-none whitespace-nowrap font-mono ${
                item.kind === "country"
                  ? "text-[10px] tracking-[0.18em] text-[#F4F0E6]/90 font-semibold drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
                  : item.kind === "state"
                    ? "text-[10px] tracking-wider text-[#C5AD8B] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
                    : "px-1.5 py-0.5 rounded bg-[#141614]/80 text-[9px] text-white border border-white/15"
              }`}
            >
              {item.name}
            </div>
          </Html>
        ))}
    </group>
  );
}

/**
 * Photorealistic 8K Day/Night + City Lights + Atmospheric Scattering + Cloud Earth Globe.
 * Supports Google-Earth-style surface click raycasting for exact (lat, lon) inspection.
 */
function PhotorealisticEarth({
  radius = 1,
  autoRotate = false,
  aurora,
  selectedPin,
  selectedPlaceName,
  showGeoLabels = false,
  onSelectCoord,
}: {
  radius?: number;
  autoRotate?: boolean;
  aurora?: AuroraForecast | null;
  selectedPin: { lat: number; lon: number } | null;
  selectedPlaceName?: string | null;
  showGeoLabels?: boolean;
  onSelectCoord?: (lat: number, lon: number) => void;
}) {
  const earthGroupRef = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);

  const [dayMap, nightMap, cloudsMap] = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const d = loader.load("/textures/8k_earth_daymap.jpg");
    const n = loader.load("/textures/2k_earth_nightmap.jpg");
    const c = loader.load("/textures/2k_earth_clouds.jpg");
    d.colorSpace = THREE.SRGBColorSpace;
    n.colorSpace = THREE.SRGBColorSpace;
    d.anisotropy = 8;
    return [d, n, c];
  }, []);

  useEffect(() => {
    return () => {
      dayMap.dispose();
      nightMap.dispose();
      cloudsMap.dispose();
    };
  }, [dayMap, nightMap, cloudsMap]);

  const sunDir = useMemo(() => getLiveSubsolarDirection(), []);

  const earthShaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        dayTexture: { value: dayMap },
        nightTexture: { value: nightMap },
        sunDirection: { value: sunDir },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalWorld;
        varying vec3 vPosWorld;
        void main() {
          vUv = uv;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vPosWorld = worldPos.xyz;
          vNormalWorld = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D dayTexture;
        uniform sampler2D nightTexture;
        uniform vec3 sunDirection;
        varying vec2 vUv;
        varying vec3 vNormalWorld;
        varying vec3 vPosWorld;

        void main() {
          vec3 N = normalize(vNormalWorld);
          vec3 L = normalize(sunDirection);
          float cosAngle = dot(N, L);

          // Soft twilight terminator transition
          float dayWeight = smoothstep(-0.14, 0.22, cosAngle);

          vec3 dayColor = texture2D(dayTexture, vUv).rgb;
          vec3 nightColor = texture2D(nightTexture, vUv).rgb * vec3(1.25, 1.05, 0.78);

          // Subtle ocean specular glint & diffuse shading
          vec3 V = normalize(cameraPosition - vPosWorld);
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 28.0) * 0.18 * dayWeight;
          float diffuse = max(cosAngle, 0.0) * 0.92 + 0.14;

          vec3 litDay = dayColor * diffuse + vec3(spec);
          vec3 finalColor = mix(nightColor * 1.15, litDay, dayWeight);

          // Subtle atmospheric Fresnel limb tint
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
          finalColor += vec3(0.28, 0.56, 0.78) * fresnel * 0.38;

          gl_FragColor = vec4(finalColor, 1.0);
        }
      `,
    });
  }, [dayMap, nightMap, sunDir]);

  const atmosphereMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = pow(0.66 - dot(vNormal, -vViewDir), 3.2);
          gl_FragColor = vec4(0.32, 0.65, 0.88, clamp(rim, 0.0, 0.55));
        }
      `,
    });
  }, []);

  useFrame((_, delta) => {
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.012;
    }
    if (autoRotate && earthGroupRef.current) {
      earthGroupRef.current.rotation.y += delta * 0.05;
    }
  });

  // Live OVATION aurora 3D point cloud mapped onto globe
  const auroraGeometry = useMemo(() => {
    if (!aurora || aurora.coordinates.length === 0) return null;
    const pts = aurora.coordinates.filter((c) => c.probability >= 10).slice(0, 1200);
    if (pts.length === 0) return null;
    const pos = new Float32Array(pts.length * 3);
    const col = new Float32Array(pts.length * 3);
    const cLow = new THREE.Color("#66C88A");
    const cHigh = new THREE.Color("#E8B059");

    pts.forEach((pt, idx) => {
      const v = latLonToVector3(pt.lat, pt.lon, radius * 1.018);
      pos[idx * 3] = v.x;
      pos[idx * 3 + 1] = v.y;
      pos[idx * 3 + 2] = v.z;
      const t = Math.min(1, pt.probability / 75);
      const c = cLow.clone().lerp(cHigh, t);
      col[idx * 3] = c.r;
      col[idx * 3 + 1] = c.g;
      col[idx * 3 + 2] = c.b;
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return geo;
  }, [aurora, radius]);

  const pinPosition = useMemo(() => {
    if (!selectedPin) return null;
    return latLonToVector3(selectedPin.lat, selectedPin.lon, radius * 1.015);
  }, [selectedPin, radius]);

  const handleSurfaceClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onSelectCoord || !earthGroupRef.current) return;
    e.stopPropagation();
    const localPoint = earthGroupRef.current.worldToLocal(e.point.clone());
    const { lat, lon } = vector3ToLatLon(localPoint);
    onSelectCoord(lat, lon);
  };

  return (
    <group ref={earthGroupRef}>
      {/* Main 8K Day/Night Earth */}
      <mesh material={earthShaderMaterial} onClick={handleSurfaceClick}>
        <sphereGeometry args={[radius, 96, 96]} />
      </mesh>

      {/* Cloud Layer */}
      <mesh ref={cloudsRef} raycast={() => null}>
        <sphereGeometry args={[radius * 1.008, 64, 64]} />
        <meshStandardMaterial
          map={cloudsMap}
          transparent
          opacity={0.34}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Atmospheric Fresnel Halo */}
      <mesh material={atmosphereMaterial} raycast={() => null}>
        <sphereGeometry args={[radius * 1.045, 64, 64]} />
      </mesh>

      {/* Live OVATION Auroral Oval Overlay */}
      {auroraGeometry && (
        <points geometry={auroraGeometry} raycast={() => null}>
          <pointsMaterial size={0.028 * radius} vertexColors transparent opacity={0.82} sizeAttenuation />
        </points>
      )}

      {/* Zoom-Gated Country, State & City Labels */}
      <GlobeGeoLabels radius={radius} enabled={showGeoLabels} />

      {/* Selected Google-Earth Pin */}
      {pinPosition && (
        <group position={pinPosition}>
          <mesh>
            <sphereGeometry args={[0.018 * radius, 16, 16]} />
            <meshBasicMaterial color="#E8B059" />
          </mesh>
          <Html center position={[0, 0.04 * radius, 0]}>
            <div className="px-2.5 py-0.5 rounded-full bg-[#141614]/95 border border-[#E8B059]/60 text-[10px] font-mono text-[#F4F0E6] whitespace-nowrap shadow">
              {selectedPlaceName
                ? `${selectedPlaceName} (${selectedPin!.lat.toFixed(1)}°, ${selectedPin!.lon.toFixed(1)}°)`
                : `${selectedPin!.lat.toFixed(2)}°, ${selectedPin!.lon.toFixed(2)}°`}
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}

function SolarCoronaSun({
  radius = 1.65,
  playing = true,
  speedMultiplier = 1,
}: {
  radius?: number;
  playing?: boolean;
  speedMultiplier?: number;
}) {
  const sunTex = useMemo(() => {
    const t = new THREE.TextureLoader().load("/textures/2k_sun.jpg");
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  useEffect(() => {
    return () => {
      sunTex.dispose();
    };
  }, [sunTex]);

  const coronaMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float glow = pow(0.68 - dot(vNormal, -vViewDir), 2.8);
          gl_FragColor = vec4(0.95, 0.58, 0.22, clamp(glow * 0.85, 0.0, 0.72));
        }
      `,
    });
  }, []);

  const meshRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (playing && meshRef.current) {
      meshRef.current.rotation.y += delta * 0.06 * speedMultiplier;
    }
  });

  return (
    <group>
      <mesh ref={meshRef}>
        <sphereGeometry args={[radius, 64, 64]} />
        <meshBasicMaterial map={sunTex} />
      </mesh>
      <mesh material={coronaMaterial}>
        <sphereGeometry args={[radius * 1.16, 48, 48]} />
      </mesh>
    </group>
  );
}

/**
 * Google-Earth-style smooth camera controller with zoom-adaptive sensitivity & Fly-To transitions.
 */
function GoogleEarthCameraRig({
  flyTarget,
  onFlyComplete,
  minDistance,
  maxDistance,
}: {
  flyTarget: { lat: number; lon: number; distance: number; nonce: number } | null;
  onFlyComplete: () => void;
  minDistance: number;
  maxDistance: number;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const animRef = useRef<{ dest: THREE.Vector3; active: boolean }>({
    dest: new THREE.Vector3(),
    active: false,
  });

  useEffect(() => {
    if (!flyTarget) return;
    animRef.current = {
      dest: latLonToVector3(flyTarget.lat, flyTarget.lon, flyTarget.distance),
      active: true,
    };
  }, [flyTarget]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    // Smooth Fly-To interpolation
    if (animRef.current.active) {
      camera.position.lerp(animRef.current.dest, Math.min(1, delta * 4.5));
      controls.target.lerp(new THREE.Vector3(0, 0, 0), Math.min(1, delta * 5));
      controls.update();
      if (camera.position.distanceTo(animRef.current.dest) < 0.03) {
        animRef.current.active = false;
        onFlyComplete();
      }
    }

    // Zoom-adaptive rotate & zoom speed (Google Earth feel!)
    const dist = camera.position.length();
    const factor = THREE.MathUtils.clamp((dist - 1.05) / 2.2, 0.16, 1.0);
    controls.rotateSpeed = 0.25 + factor * 0.65;
    controls.zoomSpeed = 0.35 + factor * 0.7;
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableDamping
      dampingFactor={0.07}
      minDistance={minDistance}
      maxDistance={maxDistance}
      onStart={() => {
        animRef.current.active = false;
      }}
    />
  );
}

function MagnetosphereLines({ kp, bz }: { kp: number; bz: number }) {
  const compression = Math.max(0.68, 1 - Math.max(0, kp - 2) * 0.04 - Math.max(0, -bz) * 0.008);

  const fieldLoops = useMemo(() => {
    const loops: Array<[number, number, number][]> = [];
    const shellRadii = [1.55, 2.05, 2.6];
    const azimuthAngles = [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3];

    for (const rMax of shellRadii) {
      for (const phi of azimuthAngles) {
        const pts: [number, number, number][] = [];
        for (let i = 0; i <= 36; i++) {
          const theta = (i / 36) * Math.PI;
          const sinT = Math.sin(theta);
          const r = rMax * sinT * sinT;
          const xBase = r * sinT * Math.cos(phi);
          const x = xBase < 0 ? xBase * compression : xBase * (2 - compression * 0.85);
          const y = r * Math.cos(theta);
          const z = r * sinT * Math.sin(phi);
          pts.push([x, y, z]);
        }
        loops.push(pts);
      }
    }
    return loops;
  }, [compression]);

  return (
    <group>
      {fieldLoops.map((pts, i) => (
        <Line
          key={i}
          points={pts}
          color={kp >= 5 ? "#D6A65C" : "#91A187"}
          lineWidth={1}
          transparent
          opacity={0.34}
        />
      ))}
    </group>
  );
}

function SceneLoadingBadge() {
  const { active, progress } = useProgress();
  if (!active) return null;
  return (
    <div className="pointer-events-none absolute top-3 right-3 px-3 py-1 rounded-full bg-[#141614]/90 border border-white/15 text-[10px] font-mono text-[#F4F0E6]">
      LOADING 3D ASSETS · {Math.round(progress)}%
    </div>
  );
}

function SolarWindParticles({
  speedMultiplier,
  playing,
  count = 140,
  startX = -5.5,
  endX = 4.5,
  earthX = 3.3,
}: {
  speedMultiplier: number;
  playing: boolean;
  count?: number;
  startX?: number;
  endX?: number;
  earthX?: number;
}) {
  const pointsRef = useRef<THREE.Points>(null);

  const [positions, baseYZ, speeds] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const yz = new Float32Array(count * 2);
    const spd = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const y = (((i * 37) % 100) / 100 - 0.5) * 2.4;
      const z = (((i * 59) % 100) / 100 - 0.5) * 2.4;
      pos[i * 3] = startX + ((i * 73) % 100) * ((endX - startX) / 100);
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      yz[i * 2] = y;
      yz[i * 2 + 1] = z;
      spd[i] = 0.8 + ((i * 19) % 10) * 0.08;
    }
    return [pos, yz, spd];
  }, [count, startX, endX]);

  useFrame((_, delta) => {
    if (!playing || !pointsRef.current) return;
    const attr = pointsRef.current.geometry.getAttribute("position") as THREE.BufferAttribute;
    const bowRadius = 1.55;
    for (let i = 0; i < count; i++) {
      let x = attr.getX(i) + delta * 1.9 * speedMultiplier * speeds[i];
      if (x > endX) x = startX;
      const y0 = baseYZ[i * 2];
      const z0 = baseYZ[i * 2 + 1];
      const dx = x - earthX;
      const dist = Math.sqrt(dx * dx + y0 * y0 + z0 * z0);
      let y = y0;
      let z = z0;
      if (dist < bowRadius && dist > 0.01) {
        const push = (bowRadius - dist) * 0.85 + 1;
        y = y0 * push;
        z = z0 * push;
      }
      attr.setXYZ(i, x, y, z);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.07} color="#D6A65C" transparent opacity={0.78} sizeAttenuation />
    </points>
  );
}

function OrbitingTerra({ playing }: { playing: boolean }) {
  const orbitRef = useRef<THREE.Group>(null);

  const orbitRing = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      pts.push([Math.cos(a) * 1.85, Math.sin(a) * 1.45, Math.sin(a) * 1.15]);
    }
    return pts;
  }, []);

  useFrame(({ clock }) => {
    if (!playing || !orbitRef.current) return;
    const t = clock.getElapsedTime() * 0.45;
    orbitRef.current.position.set(
      Math.cos(t) * 1.85,
      Math.sin(t) * 1.45,
      Math.sin(t) * 1.15
    );
    orbitRef.current.rotation.y = -t;
  });

  return (
    <group>
      <Line points={orbitRing} color="#C5AD8B" lineWidth={1.1} dashed dashSize={0.14} gapSize={0.08} />
      <group ref={orbitRef}>
        <Suspense fallback={null}>
          <NormalizedGlbModel url="/models/Terra.glb" targetRadius={0.28} spinSpeed={0.2} playing={playing} />
        </Suspense>
        <Html distanceFactor={8} position={[0, 0.4, 0]}>
          <div className="px-2 py-0.5 rounded-full bg-[#141614]/90 border border-white/20 text-[10px] font-mono text-[#F4F0E6] whitespace-nowrap">
            NASA Terra (Illustrative LEO)
          </div>
        </Html>
      </group>
    </group>
  );
}

export default function SpaceScene3D({
  mode: initialMode = "sun-to-earth",
  kp = null,
  solarWindSpeed = null,
  bz = null,
  flareClass = null,
  aurora = null,
  compact = false,
}: SpaceSceneProps) {
  const [mode, setMode] = useState<SceneMode>(initialMode);
  const [playing, setPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);
  const [showMagnetosphere, setShowMagnetosphere] = useState(true);
  const [selectedPin, setSelectedPin] = useState<{ lat: number; lon: number } | null>({
    lat: 12.97,
    lon: 77.59,
  });
  const [selectedPlaceName, setSelectedPlaceName] = useState<string | null>(
    "Bengaluru, Karnataka, India"
  );
  const [flyTarget, setFlyTarget] = useState<{
    lat: number;
    lon: number;
    distance: number;
    nonce: number;
  } | null>(null);
  const flyNonceRef = useRef(0);
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    if (!selectedPin || mode !== "earth-magnetosphere") return;
    const controller = new AbortController();
    fetch(`/api/geocode?lat=${selectedPin.lat}&lon=${selectedPin.lon}`, {
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { place?: string } | null) => {
        if (data?.place) setSelectedPlaceName(data.place);
      })
      .catch(() => {
        // Ignore abort / transient lookup errors
      });
    return () => controller.abort();
  }, [selectedPin, mode]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const canvas = document.createElement("canvas");
        const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
        if (!gl) setWebglSupported(false);
      } catch {
        setWebglSupported(false);
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const effectiveWindFactor = Math.max(0.6, ((solarWindSpeed ?? 400) / 400) * simSpeed);
  const kpValue = kp ?? 2;
  const bzValue = bz ?? 0;

  const triggerFlyTo = (lat: number, lon: number, distance = 1.45) => {
    setMode("earth-magnetosphere");
    setSelectedPin({ lat, lon });
    flyNonceRef.current += 1;
    setFlyTarget({ lat, lon, distance, nonce: flyNonceRef.current });
  };

  // Compute local space-weather summary for the clicked/selected Earth coordinate
  const localTelemetry = useMemo(() => {
    if (!selectedPin) return null;
    const subsolar = getLiveSubsolarDirection();
    const clickedVec = latLonToVector3(selectedPin.lat, selectedPin.lon, 1);
    const isDaylight = clickedVec.dot(subsolar) > 0;

    let nearestAuroraProb = 0;
    if (aurora && aurora.coordinates.length > 0) {
      let bestDist = Infinity;
      for (const pt of aurora.coordinates) {
        const d = Math.abs(pt.lat - selectedPin.lat) + Math.abs(pt.lon - selectedPin.lon);
        if (d < bestDist) {
          bestDist = d;
          if (d < 8) nearestAuroraProb = pt.probability;
        }
      }
    }

    const absLat = Math.abs(selectedPin.lat);
    const zoneLabel =
      absLat >= 60
        ? "High-Latitude Auroral / Polar Zone"
        : absLat <= 22
          ? "Equatorial Ionization Anomaly Belt"
          : "Mid-Latitude Ionosphere";

    return {
      isDaylight,
      nearestAuroraProb,
      zoneLabel,
    };
  }, [selectedPin, aurora]);

  return (
    <div className="sentinel-dark-card overflow-hidden flex flex-col border border-white/10 shadow-sm">
      {/* Primary Mode & Simulation Controls */}
      <div className="px-4 py-3 border-b border-white/10 bg-[#141614] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "sun-to-earth", label: "Sun → Earth" },
              { id: "earth-magnetosphere", label: "8K Google-Earth Globe" },
              { id: "sun-surface", label: "Solar Corona" },
              { id: "satellite-orbit", label: "NASA Terra Orbit" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setMode(tab.id)}
              className={`px-3 py-1 rounded-full text-[11px] font-mono transition-colors cursor-pointer ${
                mode === tab.id
                  ? "bg-[#F4F0E6] text-[#141614] font-medium"
                  : "bg-white/5 text-white/70 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 text-[11px] font-mono">
          {mode === "earth-magnetosphere" && (
            <button
              onClick={() => setShowMagnetosphere((v) => !v)}
              className="px-2.5 py-1 rounded-full bg-white/10 text-white/80 hover:text-white cursor-pointer"
            >
              {showMagnetosphere ? "Hide Mag Lines" : "Show Mag Lines"}
            </button>
          )}
          <label className="hidden sm:flex items-center gap-1.5 text-white/65">
            <span>Flow</span>
            <input
              type="range"
              min={0.5}
              max={2.5}
              step={0.25}
              value={simSpeed}
              onChange={(e) => setSimSpeed(Number(e.target.value))}
              className="w-16 accent-[#C5AD8B]"
            />
            <span className="text-[#C5AD8B] w-7">{simSpeed.toFixed(1)}×</span>
          </label>
          <button
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {playing ? "Pause" : "Play"}
          </button>
          <button
            onClick={() => {
              setSimSpeed(1);
              setPlaying(true);
              flyNonceRef.current += 1;
              setFlyTarget({ lat: 20, lon: 40, distance: 3.4, nonce: flyNonceRef.current });
            }}
            title="Reset View"
            className="p-1.5 rounded-full bg-white/10 text-white/70 hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Google-Earth Fly-To Destination Strip */}
      <div className="px-4 py-2 bg-[#1A1D1A] border-b border-white/8 flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
        <span className="inline-flex items-center gap-1 text-[#C5AD8B] mr-1">
          <Compass className="w-3 h-3" /> FLY TO:
        </span>
        {FLY_TO_PRESETS.map((preset) => (
          <button
            key={preset.id}
            onClick={() => triggerFlyTo(preset.lat, preset.lon, preset.distance)}
            className={`px-2.5 py-0.5 rounded-full transition-colors cursor-pointer ${
              selectedPin &&
              Math.abs(selectedPin.lat - preset.lat) < 0.5 &&
              Math.abs(selectedPin.lon - preset.lon) < 0.5 &&
              mode === "earth-magnetosphere"
                ? "bg-[#4D6656] text-white"
                : "bg-white/5 text-white/70 hover:bg-white/15 hover:text-white"
            }`}
          >
            {preset.label}
          </button>
        ))}
        <span className="ml-auto text-white/45 hidden md:inline">
          Click anywhere on Earth to inspect & zoom
        </span>
      </div>

      {/* 3D WebGL Canvas Viewport */}
      <div className={`relative w-full bg-[#0E100E] ${compact ? "h-[360px]" : "h-[520px]"}`}>
        {!webglSupported ? (
          <div className="h-full flex flex-col items-center justify-center p-6 text-center">
            <div className="text-xs font-mono uppercase tracking-wider text-[#C5AD8B] mb-2">
              WebGL Fallback View
            </div>
            <p className="text-sm text-white/70 max-w-md">
              Hardware WebGL rendering is unavailable in this browser session. Live NOAA telemetry remains active across all charts and impact modules.
            </p>
          </div>
        ) : (
          <SceneErrorBoundary
            fallback={
              <div className="h-full flex items-center justify-center text-xs font-mono text-white/70">
                3D model viewport fallback active — telemetry services remain online.
              </div>
            }
          >
            <Canvas
              camera={{
                position: mode === "sun-to-earth" ? [0, 2.4, 9.2] : [0, 1.2, 3.4],
                fov: 40,
                near: 0.02,
                far: 120,
              }}
            >
              <color attach="background" args={["#0E100E"]} />
              <ambientLight intensity={0.65} />
              <directionalLight position={[-6, 3, 4]} intensity={2.1} color="#fff1d6" />
              <pointLight position={[4, -2, -4]} intensity={0.4} color="#91A187" />
              <Stars radius={50} depth={30} count={1100} factor={2.2} saturation={0} fade />

              {mode === "sun-to-earth" && (
                <group>
                  <group position={[-4.5, 0, 0]}>
                    <SolarCoronaSun radius={1.5} playing={playing} speedMultiplier={simSpeed} />
                    <Html position={[0, -2.05, 0]} center>
                      <div className="px-2.5 py-0.5 rounded-full bg-[#141614]/90 border border-white/15 text-[10px] font-mono text-[#D6A65C] whitespace-nowrap">
                        Solar Corona · Flare {flareClass ?? "Quiet"}
                      </div>
                    </Html>
                  </group>

                  <SolarWindParticles
                    speedMultiplier={effectiveWindFactor}
                    playing={playing}
                    startX={-2.8}
                    endX={4.8}
                    earthX={3.3}
                  />

                  <group position={[1.55, 0.35, 0]}>
                    <mesh>
                      <octahedronGeometry args={[0.1, 0]} />
                      <meshStandardMaterial color="#C5AD8B" emissive="#C5AD8B" emissiveIntensity={0.4} />
                    </mesh>
                    <Html position={[0, 0.38, 0]} center>
                      <div className="px-2 py-0.5 rounded-full bg-[#141614]/90 border border-white/15 text-[9px] font-mono text-[#C5AD8B] whitespace-nowrap">
                        L1 Halo (Aditya-L1 / DSCOVR)
                      </div>
                    </Html>
                  </group>

                  <group position={[3.3, 0, 0]}>
                    <PhotorealisticEarth
                      radius={0.95}
                      autoRotate={playing}
                      aurora={aurora}
                      selectedPin={null}
                    />
                    <MagnetosphereLines kp={kpValue} bz={bzValue} />
                    <Html position={[0, -1.55, 0]} center>
                      <div className="px-2.5 py-0.5 rounded-full bg-[#141614]/90 border border-white/15 text-[10px] font-mono text-[#F4F0E6] whitespace-nowrap">
                        8K Day/Night Earth · Kp {kp != null ? kp.toFixed(1) : "N/A"} · {solarWindSpeed != null ? `${solarWindSpeed.toFixed(0)} km/s` : "N/A"}
                      </div>
                    </Html>
                  </group>

                  <OrbitControls enablePan={false} minDistance={3.2} maxDistance={14} />
                </group>
              )}

              {mode === "earth-magnetosphere" && (
                <group>
                  <PhotorealisticEarth
                    radius={1.0}
                    autoRotate={false}
                    aurora={aurora}
                    selectedPin={selectedPin}
                    selectedPlaceName={selectedPlaceName}
                    showGeoLabels
                    onSelectCoord={(lat, lon) => triggerFlyTo(lat, lon, 1.42)}
                  />
                  {showMagnetosphere && <MagnetosphereLines kp={kpValue} bz={bzValue} />}
                  <GoogleEarthCameraRig
                    flyTarget={flyTarget}
                    onFlyComplete={() => setFlyTarget(null)}
                    minDistance={1.18}
                    maxDistance={7.5}
                  />
                </group>
              )}

              {mode === "sun-surface" && (
                <group>
                  <SolarCoronaSun radius={1.75} playing={playing} speedMultiplier={simSpeed} />
                  <Html position={[1.3, 1.1, 0.8]}>
                    <div className="px-2.5 py-1 rounded-full bg-[#141614]/90 border border-[#D6A65C]/40 text-[10px] font-mono text-[#F4F0E6] whitespace-nowrap">
                      GOES XRS Current: {flareClass ?? "Background"}
                    </div>
                  </Html>
                  <OrbitControls enablePan={false} minDistance={2.6} maxDistance={10} />
                </group>
              )}

              {mode === "satellite-orbit" && (
                <group>
                  <PhotorealisticEarth
                    radius={1.0}
                    autoRotate={playing}
                    aurora={aurora}
                    selectedPin={null}
                  />
                  <OrbitingTerra playing={playing} />
                  <OrbitControls enablePan={false} minDistance={1.8} maxDistance={9} />
                </group>
              )}
            </Canvas>
            <SceneLoadingBadge />
          </SceneErrorBoundary>
        )}

        {/* Google-Earth Local Telemetry HUD Card when inspecting Earth */}
        {mode === "earth-magnetosphere" && selectedPin && localTelemetry && (
          <div className="absolute top-3 left-3 max-w-[290px] p-3.5 rounded-xl bg-[#141614]/92 backdrop-blur border border-white/15 text-[11px] font-mono text-[#F4F0E6] space-y-1 shadow-lg">
            {selectedPlaceName && (
              <div className="text-xs font-sans font-semibold text-white">
                {selectedPlaceName}
              </div>
            )}
            <div className="flex items-center gap-1.5 text-[#E8B059]">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>
                {Math.abs(selectedPin.lat).toFixed(2)}°{selectedPin.lat >= 0 ? "N" : "S"},{" "}
                {Math.abs(selectedPin.lon).toFixed(2)}°{selectedPin.lon >= 0 ? "E" : "W"}
              </span>
            </div>
            <div className="text-white/75">{localTelemetry.zoneLabel}</div>
            <div className="text-[#91A187]">
              {localTelemetry.isDaylight ? "☀ Sunlit Hemisphere (D-Region Active)" : "🌙 Nightside (City Lights / Aurora Window)"}
            </div>
            <div className="text-white/65">
              OVATION Aurora Prob: {localTelemetry.nearestAuroraProb}%
            </div>
          </div>
        )}

        {/* Scientific Integrity Watermark */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
          <span className="px-2.5 py-1 rounded-full bg-[#141614]/85 border border-white/10 text-[#C5AD8B]">
            8K Day/Night UTC Terminator · Illustrative 3D Scale
          </span>
          <span className="px-2.5 py-1 rounded-full bg-[#141614]/85 border border-white/10 text-white/65">
            Scroll to zoom to surface · Click Earth to fly & inspect
          </span>
        </div>
      </div>
    </div>
  );
}
