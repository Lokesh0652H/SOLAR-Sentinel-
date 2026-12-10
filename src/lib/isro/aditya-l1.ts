export interface AdityaPayloadSpec {
  id: string;
  name: string;
  fullName: string;
  scienceFocus: string;
  liveProxyInSentinel: string;
  dataArchiveFormat: string;
  portalUrl: string;
}

export const ISRO_ADITYA_L1_META = {
  mission: "Aditya-L1",
  agency: "ISRO (Indian Space Research Organisation)",
  orbit: "Sun-Earth L1 Halo Orbit (~1.5 million km sunward of Earth)",
  launchDate: "2023-09-02",
  dataPortal: "https://pradan.issdc.gov.in/al1",
  overviewPortal: "https://www.issdc.gov.in/adityal1.html",
  proposalsPortal: "https://alpps.issdc.gov.in",
  apiStatusNote:
    "ISRO ISSDC PRADAN distributes calibrated Aditya-L1 science datasets (FITS / HDF5 / CSV) via authenticated portal downloads rather than an unauthenticated public real-time JSON REST API. Solar Sentinel displays live NOAA/GOES/NASA L1 & X-ray equivalents alongside official ISRO mission context and portal links without fabricating ISRO measurements.",
} as const;

export const ADITYA_L1_PAYLOADS: AdityaPayloadSpec[] = [
  {
    id: "VELC",
    name: "VELC",
    fullName: "Visible Emission Line Coronagraph",
    scienceFocus: "Solar corona imaging, CME initiation & kinematics near the solar limb",
    liveProxyInSentinel: "NASA DONKI CMEs & WSA-Enlil Propagation (/solar/events, /forecast)",
    dataArchiveFormat: "FITS (ISSDC PRADAN)",
    portalUrl: "https://pradan.issdc.gov.in/al1",
  },
  {
    id: "SUIT",
    name: "SUIT",
    fullName: "Solar Ultraviolet Imaging Telescope",
    scienceFocus: "Near-UV (200–400 nm) photosphere & chromosphere active-region dynamics",
    liveProxyInSentinel: "GOES Flare Active Regions & 3D NASA Sun View (/earth)",
    dataArchiveFormat: "FITS (ISSDC PRADAN)",
    portalUrl: "https://pradan.issdc.gov.in/al1",
  },
  {
    id: "SoLEXS",
    name: "SoLEXS",
    fullName: "Solar Low Energy X-ray Spectrometer",
    scienceFocus: "Soft X-ray (1–22 keV) solar flare spectra & coronal heating",
    liveProxyInSentinel: "NOAA GOES-18 0.1–0.8 nm X-Ray Flux (/solar)",
    dataArchiveFormat: "FITS / Lightcurve Archives (ISSDC)",
    portalUrl: "https://pradan.issdc.gov.in/al1",
  },
  {
    id: "HEL1OS",
    name: "HEL1OS",
    fullName: "High Energy L1 Orbiting X-ray Spectrometer",
    scienceFocus: "Hard X-ray (10–150 keV) impulsive flare electron acceleration",
    liveProxyInSentinel: "GOES Flare Peak Classification & Alerts (/solar/events)",
    dataArchiveFormat: "FITS (ISSDC PRADAN)",
    portalUrl: "https://pradan.issdc.gov.in/al1",
  },
  {
    id: "ASPEX",
    name: "ASPEX",
    fullName: "Aditya Solar Wind Particle Experiment",
    scienceFocus: "In-situ solar wind protons, alpha particles & suprathermal ions at L1",
    liveProxyInSentinel: "NOAA RTSW Solar Wind Plasma Speed & Density (/solar)",
    dataArchiveFormat: "CDF / HDF5 (ISSDC PRADAN)",
    portalUrl: "https://pradan.issdc.gov.in/al1",
  },
  {
    id: "PAPA",
    name: "PAPA",
    fullName: "Plasma Analyser Package for Aditya",
    scienceFocus: "Solar wind electron & ion energy-mass distribution at L1",
    liveProxyInSentinel: "NOAA RTSW L1 Plasma Stream (/solar)",
    dataArchiveFormat: "CDF / HDF5 (ISSDC PRADAN)",
    portalUrl: "https://pradan.issdc.gov.in/al1",
  },
  {
    id: "MAG",
    name: "MAG",
    fullName: "Fluxgate Magnetometer",
    scienceFocus: "In-situ L1 Interplanetary Magnetic Field (Bt, Bz) before Earth arrival",
    liveProxyInSentinel: "NOAA RTSW IMF Bt & Bz Telemetry (/solar, /impacts/gps)",
    dataArchiveFormat: "CDF / CSV (ISSDC PRADAN)",
    portalUrl: "https://pradan.issdc.gov.in/al1",
  },
];
