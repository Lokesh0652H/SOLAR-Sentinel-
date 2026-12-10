import type { SeverityLevel } from "@/config/theme";

export type ImpactDomainId =
  | "gps"
  | "satellites"
  | "radio"
  | "aviation"
  | "power"
  | "aurora";

export interface DataSourceHealth {
  id: string;
  name: string;
  provider: "NOAA SWPC" | "NASA DONKI" | "Google Gemini";
  url: string;
  status: "ok" | "degraded" | "unavailable";
  lastFetchedAt: string;
  sourceTimestamp: string | null;
  cacheAgeSeconds: number;
  latencyMs: number;
  recordCount: number;
  error?: string;
}

export interface KpObservation {
  timestamp: string;
  kp: number;
  aRunning: number | null;
  stationCount: number | null;
  classification: string;
  noaaScale: string;
}

export interface KpForecastPoint {
  timestamp: string;
  kp: number;
  observedType: "observed" | "estimated" | "predicted";
  noaaScale: string | null;
}

export interface SolarWindPoint {
  timestamp: string;
  speedKmS: number | null;
  densityPerCm3: number | null;
  temperatureK: number | null;
  source: string;
  active: boolean;
}

export interface MagFieldPoint {
  timestamp: string;
  bt: number | null;
  bx: number | null;
  by: number | null;
  bz: number | null;
  source: string;
  active: boolean;
}

export interface XrayFluxPoint {
  timestamp: string;
  fluxShort: number | null;
  fluxLong: number | null;
  flareClass: string;
  satellite: number;
}

export interface ProtonFluxPoint {
  timestamp: string;
  energy: string;
  flux: number;
  satellite: number;
}

export interface SolarFlareEvent {
  id: string;
  beginTime: string;
  maxTime: string;
  endTime: string | null;
  maxClass: string;
  currentClass: string | null;
  satellite: number;
  maxXrlong: number | null;
  source: string;
  sourceUrl: string;
}

export interface EnlilPrediction {
  estimatedShockArrivalTime: string | null;
  isEarthGB: boolean;
  isEarthMinorImpact: boolean;
  kp90: number | null;
  kp135: number | null;
  kp180: number | null;
  link: string;
  modelCompletionTime: string | null;
}

export interface CMEEvent {
  id: string;
  startTime: string;
  sourceLocation: string;
  activeRegionNum: number | null;
  note: string;
  instruments: string[];
  speedKmS: number | null;
  halfAngleDeg: number | null;
  latitude: number | null;
  longitude: number | null;
  type: string | null;
  link: string;
  enlilPredictions: EnlilPrediction[];
}

export interface EnlilTimeSeriesPoint {
  timestamp: string;
  densityPerCm3: number;
  speedKmS: number;
  temperatureK: number;
  bTotalNT: number;
}

export interface OfficialAlert {
  id: string;
  productId: string;
  issueDatetime: string;
  message: string;
  title: string;
  code: string;
  category:
    | "Geomagnetic"
    | "Solar Radiation"
    | "Radio Blackout"
    | "Electron Flux"
    | "Solar Flare"
    | "Summary"
    | "Other";
  severity: SeverityLevel;
  sourceUrl: string;
}

export interface NoaaScaleDay {
  dayOffset: number;
  dateStamp: string;
  timeStamp: string;
  r: { scale: number | null; text: string | null; minorProb: number | null; majorProb: number | null };
  s: { scale: number | null; text: string | null; prob: number | null };
  g: { scale: number | null; text: string | null };
}

export interface AuroraPoint {
  lon: number;
  lat: number;
  probability: number;
}

export interface AuroraForecast {
  observationTime: string;
  forecastTime: string;
  maxProbability: number;
  activePointsCount: number;
  northernPeakLat: number | null;
  coordinates: AuroraPoint[];
  sourceUrl: string;
}

export interface DrapSnapshot {
  validAt: string | null;
  maxFrequencyMHz: number | null;
  affectedCells: number;
  peakLatitude: number | null;
  peakLongitude: number | null;
  regionSummary: string;
  statusNote: string;
  sourceUrl: string;
}

export interface EvidenceCitation {
  indicator: string;
  value: string;
  timestamp: string;
  source: string;
  sourceUrl: string;
}

export interface ImpactAssessment {
  domain: ImpactDomainId;
  title: string;
  level: SeverityLevel;
  statusLabel: string;
  confidence: "High" | "Moderate" | "Low";
  summary: string;
  evidence: EvidenceCitation[];
  limitations: string;
  whatToMonitor: string;
}

export interface SpaceWeatherSnapshot {
  generatedAt: string;
  overallSeverity: SeverityLevel;
  overallHeadline: string;
  current: {
    kp: KpObservation | null;
    solarWind: SolarWindPoint | null;
    magField: MagFieldPoint | null;
    xrayFlux: XrayFluxPoint | null;
    protonFlux10MeV: ProtonFluxPoint | null;
    noaaScales: NoaaScaleDay | null;
    drap: DrapSnapshot | null;
  };
  series: {
    kpObserved: KpObservation[];
    kpForecast: KpForecastPoint[];
    solarWind: SolarWindPoint[];
    magField: MagFieldPoint[];
    xrayFlux: XrayFluxPoint[];
    protons: ProtonFluxPoint[];
    enlil: EnlilTimeSeriesPoint[];
  };
  events: {
    flares: SolarFlareEvent[];
    cmes: CMEEvent[];
    alerts: OfficialAlert[];
  };
  aurora: AuroraForecast | null;
  noaaScaleForecast: NoaaScaleDay[];
  impacts: ImpactAssessment[];
  health: DataSourceHealth[];
}

export interface AIAnalysisOutput {
  summary: string;
  conditions: Array<{
    metric: string;
    reading: string;
    interpretation: string;
    timestamp: string;
  }>;
  impact_assessments: Array<{
    domain: string;
    level: string;
    explanation: string;
    uncertainty: string;
  }>;
  official_alerts: Array<{
    code: string;
    summary: string;
    issued_at: string;
  }>;
  evidence: Array<{
    source: string;
    url: string;
    timestamp: string;
    observation: string;
  }>;
  confidence: string;
  limitations: string;
  recommended_monitoring: string[];
  generatedAt: string;
  modelUsed: string;
  groundedOnSnapshotAt: string;
  mode: "gemini" | "deterministic-fallback";
  notice?: string;
}

export interface UserPreferences {
  enabledCategories: OfficialAlert["category"][];
  kpAlertThreshold: number;
  xrayAlertClass: "C" | "M" | "X";
  browserNotificationsEnabled: boolean;
  defaultTimeWindowHours: 24 | 72 | 168;
}

export interface SavedReportRecord {
  id: string;
  title: string;
  createdAt: string;
  snapshotTimestamp: string;
  eventRefId?: string;
  overallSeverity: SeverityLevel;
  summary: string;
  snapshot: SpaceWeatherSnapshot;
  aiAnalysis?: AIAnalysisOutput | null;
}
