/* ══════════════════════════════════════════════════════════
   BICO — Chart Color Palette
   8 semantic chart colors consumed via Tailwind:
     bg-chart-1, bg-chart-2, ... bg-chart-8
   ══════════════════════════════════════════════════════════ */

/** Chart palette as string array for Recharts / inline usage */
export const CHART_COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
  'hsl(var(--chart-6))',
  'hsl(var(--chart-7))',
  'hsl(var(--chart-8))',
] as const;

/** Fallback hex values for Recharts (doesn't support hsl(var())) */
export const CHART_COLORS_HEX = [
  '#0d9488', // teal-600
  '#f59e0b', // amber-500
  '#3b82f6', // blue-500
  '#ef4444', // red-500
  '#8b5cf6', // violet-500
  '#06b6d4', // cyan-500
  '#22c55e', // green-500
  '#ec4899', // pink-500
] as const;

/** Get chart color by index (hex fallback for libraries that need it) */
export function getChartColor(index: number): string {
  return CHART_COLORS_HEX[index % CHART_COLORS_HEX.length];
}
