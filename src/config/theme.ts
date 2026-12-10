/**
 * Centralized minimal Bento design tokens for SOLAR SENTINEL
 * Inspired by clean warm-stone, white-card, sage-olive & charcoal-rail dashboards.
 */
export const THEME_TOKENS = {
  colors: {
    bgPrimary: "#ECECE7",
    bgSecondary: "#FFFFFF",
    panelElevated: "#F7F7F4",
    deepForest: "#4D6656",
    olive: "#5E7866",
    mutedSage: "#7A9482",
    warmIvory: "#161817",
    textSecondary: "#686D66",
    sandstone: "#B88A44",
    copper: "#B4643E",
    warningAmber: "#C7862B",
    criticalRed: "#B84339",
    borderSubtle: "rgba(22, 24, 23, 0.08)",
    borderStrong: "rgba(22, 24, 23, 0.16)",
  },
  severity: {
    quiet: {
      label: "Quiet",
      color: "#2F5D43",
      bg: "#E6F0E9",
      border: "rgba(47, 93, 67, 0.22)",
    },
    elevated: {
      label: "Elevated",
      color: "#8C6223",
      bg: "#F8F0DC",
      border: "rgba(140, 98, 35, 0.24)",
    },
    moderate: {
      label: "Moderate",
      color: "#9E5C1E",
      bg: "#FBEBD8",
      border: "rgba(158, 92, 30, 0.26)",
    },
    high: {
      label: "High",
      color: "#A84A2A",
      bg: "#FCE4DC",
      border: "rgba(168, 74, 42, 0.28)",
    },
    critical: {
      label: "Critical",
      color: "#9E2F26",
      bg: "#FADCD9",
      border: "rgba(158, 47, 38, 0.32)",
    },
    unavailable: {
      label: "Unavailable",
      color: "#686D66",
      bg: "#EFEFE9",
      border: "rgba(104, 109, 102, 0.22)",
    },
  },
} as const;

export type SeverityLevel = keyof typeof THEME_TOKENS.severity;
