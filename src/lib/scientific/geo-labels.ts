export interface GlobeGeoLabel {
  name: string;
  lat: number;
  lon: number;
  kind: "country" | "state" | "city";
}

export const GLOBE_GEO_LABELS: GlobeGeoLabel[] = [
  // Major Countries / Regions (visible at mid-to-far zoom)
  { name: "INDIA", lat: 21.5, lon: 78.9, kind: "country" },
  { name: "UNITED STATES", lat: 39.5, lon: -98.35, kind: "country" },
  { name: "CANADA", lat: 56.1, lon: -106.3, kind: "country" },
  { name: "BRAZIL", lat: -14.2, lon: -51.9, kind: "country" },
  { name: "NORWAY", lat: 64.5, lon: 11.5, kind: "country" },
  { name: "SWEDEN", lat: 62.0, lon: 15.5, kind: "country" },
  { name: "UNITED KINGDOM", lat: 54.0, lon: -2.0, kind: "country" },
  { name: "FRANCE", lat: 46.6, lon: 2.2, kind: "country" },
  { name: "GERMANY", lat: 51.1, lon: 10.4, kind: "country" },
  { name: "JAPAN", lat: 36.2, lon: 138.2, kind: "country" },
  { name: "AUSTRALIA", lat: -25.3, lon: 133.7, kind: "country" },
  { name: "SOUTH AFRICA", lat: -30.5, lon: 22.9, kind: "country" },
  { name: "EGYPT", lat: 26.8, lon: 30.8, kind: "country" },
  { name: "GREENLAND", lat: 71.7, lon: -42.6, kind: "country" },
  { name: "ICELAND", lat: 64.9, lon: -19.0, kind: "country" },

  // Indian States & Regions (visible on zoom-in)
  { name: "Karnataka", lat: 14.5, lon: 75.7, kind: "state" },
  { name: "Maharashtra", lat: 19.7, lon: 75.7, kind: "state" },
  { name: "Tamil Nadu", lat: 11.1, lon: 78.6, kind: "state" },
  { name: "Kerala", lat: 10.8, lon: 76.2, kind: "state" },
  { name: "Andhra Pradesh", lat: 15.9, lon: 79.7, kind: "state" },
  { name: "Gujarat", lat: 22.2, lon: 71.1, kind: "state" },
  { name: "Rajasthan", lat: 27.0, lon: 74.2, kind: "state" },
  { name: "Uttar Pradesh", lat: 26.8, lon: 80.9, kind: "state" },
  { name: "West Bengal", lat: 22.9, lon: 87.8, kind: "state" },
  { name: "Ladakh", lat: 34.1, lon: 77.5, kind: "state" },

  // Global States / Regions (visible on zoom-in)
  { name: "California", lat: 36.7, lon: -119.4, kind: "state" },
  { name: "Texas", lat: 31.9, lon: -99.9, kind: "state" },
  { name: "Florida", lat: 27.6, lon: -81.5, kind: "state" },
  { name: "Alaska", lat: 64.2, lon: -149.5, kind: "state" },
  { name: "Troms", lat: 69.2, lon: 18.9, kind: "state" },
  { name: "Svalbard", lat: 78.2, lon: 15.6, kind: "state" },
  { name: "Bavaria", lat: 48.8, lon: 11.5, kind: "state" },
  { name: "Kanto", lat: 35.9, lon: 139.6, kind: "state" },
  { name: "New South Wales", lat: -32.0, lon: 147.0, kind: "state" },

  // Key Cities / Spaceports
  { name: "Bengaluru", lat: 12.97, lon: 77.59, kind: "city" },
  { name: "Sriharikota (ISRO)", lat: 13.72, lon: 80.23, kind: "city" },
  { name: "Mumbai", lat: 19.07, lon: 72.88, kind: "city" },
  { name: "New Delhi", lat: 28.61, lon: 77.21, kind: "city" },
  { name: "Chennai", lat: 13.08, lon: 80.27, kind: "city" },
  { name: "Tromsø", lat: 69.65, lon: 18.96, kind: "city" },
  { name: "Reykjavík", lat: 64.15, lon: -21.94, kind: "city" },
  { name: "Cape Canaveral", lat: 28.39, lon: -80.6, kind: "city" },
  { name: "Tokyo", lat: 35.68, lon: 139.69, kind: "city" },
  { name: "London", lat: 51.51, lon: -0.13, kind: "city" },
];
