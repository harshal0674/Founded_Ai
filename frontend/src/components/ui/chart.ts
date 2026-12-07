/** Recharts styling backed by Astryx colour tokens, so charts follow the active theme and light/dark mode. */
export const chartColors = {
  accent: "var(--color-accent)",
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  error: "var(--color-error)",
  text: "var(--color-text-primary)",
  muted: "var(--color-text-secondary)",
  grid: "var(--color-border)",
};

export const axisTick = { fontSize: 11, fill: chartColors.muted };

export const tooltipStyle = {
  backgroundColor: "var(--color-background-surface)",
  border: "1px solid var(--color-border)",
  borderRadius: 8,
  color: chartColors.text,
  fontSize: 12,
};

/** Categorical series palette (pies, multi-series charts), still theme-aware. */
export const seriesColors = [
  "var(--color-accent)",
  "var(--color-text-blue)",
  "var(--color-text-green)",
  "var(--color-text-orange)",
  "var(--color-text-purple)",
];
