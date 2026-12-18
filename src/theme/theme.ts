// Design tokens taken from the Vetan mockups. Use these instead of hard-coded colors in screens.
export const colors = {
  primary: "#0B4A9E",
  primaryDark: "#083A7E",
  primarySoft: "#E6EEF9",
  bg: "#F4F6FA",
  card: "#FFFFFF",
  text: "#0F1B2D",
  muted: "#6B7686",
  border: "#E3E8F0",
  success: "#1E8E4E",
  successSoft: "#E3F5EA",
  warning: "#B7791F",
  warningSoft: "#FDF1DC",
  danger: "#C62828",
  dangerSoft: "#FBE6E6",
  white: "#FFFFFF",
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const font = {
  size: { xs: 11, sm: 13, md: 15, lg: 18, xl: 22, xxl: 28 },
  weight: { regular: "400", medium: "500", semibold: "600", bold: "700" },
} as const;
