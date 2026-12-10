import * as THREE from "three";

export interface FlyToPreset {
  id: string;
  label: string;
  lat: number;
  lon: number;
  distance: number;
}

export const FLY_TO_PRESETS: FlyToPreset[] = [
  { id: "global", label: "Global", lat: 20, lon: 40, distance: 3.4 },
  { id: "bengaluru", label: "Bengaluru · ISRO", lat: 12.97, lon: 77.59, distance: 1.42 },
  { id: "tromso", label: "Tromsø · Aurora", lat: 69.65, lon: 18.96, distance: 1.48 },
  { id: "kennedy", label: "Cape Canaveral", lat: 28.39, lon: -80.6, distance: 1.45 },
  { id: "tokyo", label: "Tokyo", lat: 35.68, lon: 139.69, distance: 1.45 },
  { id: "reykjavik", label: "Reykjavík", lat: 64.15, lon: -21.94, distance: 1.48 },
];

/**
 * Converts geographic (lat, lon) in degrees to 3D Cartesian coordinates on a sphere of radius r.
 * Matches standard Three.js SphereGeometry equirectangular UV mapping.
 */
export function latLonToVector3(lat: number, lon: number, radius = 1): THREE.Vector3 {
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
export function vector3ToLatLon(vec: THREE.Vector3): { lat: number; lon: number } {
  const n = vec.clone().normalize();
  const lat = 90 - Math.acos(THREE.MathUtils.clamp(n.y, -1, 1)) * (180 / Math.PI);
  const lon = ((Math.atan2(n.z, -n.x) * (180 / Math.PI) - 180 + 540) % 360) - 180;
  return { lat: Number(lat.toFixed(2)), lon: Number(lon.toFixed(2)) };
}

/**
 * Computes real-time UTC subsolar direction in Earth's local coordinate frame.
 */
export function getLiveSubsolarDirection(): THREE.Vector3 {
  const now = new Date();
  const utcHours =
    now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
  const subsolarLon = (12 - utcHours) * 15;
  const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 0));
  const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86_400_000);
  const declination = 23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));
  return latLonToVector3(declination, subsolarLon, 1).normalize();
}

export const EARTH_VERTEX_SHADER = `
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
`;

export const EARTH_FRAGMENT_SHADER = `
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

    float dayWeight = smoothstep(-0.14, 0.22, cosAngle);

    vec3 dayColor = texture2D(dayTexture, vUv).rgb;
    vec3 nightColor = texture2D(nightTexture, vUv).rgb * vec3(1.25, 1.05, 0.78);

    vec3 V = normalize(cameraPosition - vPosWorld);
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 28.0) * 0.18 * dayWeight;
    float diffuse = max(cosAngle, 0.0) * 0.92 + 0.14;

    vec3 litDay = dayColor * diffuse + vec3(spec);
    vec3 finalColor = mix(nightColor * 1.15, litDay, dayWeight);

    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.6);
    finalColor += vec3(0.28, 0.56, 0.78) * fresnel * 0.38;

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const ATMOSPHERE_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const ATMOSPHERE_FRAGMENT_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float rim = pow(0.66 - dot(vNormal, -vViewDir), 3.2);
    gl_FragColor = vec4(0.32, 0.65, 0.88, clamp(rim, 0.0, 0.55));
  }
`;
