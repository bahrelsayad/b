/* ══════════════════════════════════════════════════════════
   BICO — Gradient Color Map
   Maps Tailwind color names → hex for inline gradient styles.
   Used by StorePage banners (dynamic gradients from DB).
   ══════════════════════════════════════════════════════════ */

/** Tailwind class name → hex color mapping */
export const COLOR_MAP: Record<string, string> = {
  'red-500':'#ef4444','red-600':'#dc2626','rose-500':'#f43f5e','rose-600':'#e11d48',
  'pink-500':'#ec4899','pink-600':'#db2777','fuchsia-500':'#d946ef','fuchsia-600':'#c026d3',
  'purple-500':'#a855f7','purple-600':'#9333ea','violet-500':'#8b5cf6','violet-600':'#7c3aed','violet-700':'#6d28d9',
  'indigo-500':'#6366f1','indigo-600':'#4f46e5','indigo-700':'#4338ca','blue-500':'#3b82f6','blue-600':'#2563eb','blue-700':'#1d4ed8',
  'cyan-500':'#06b6d4','cyan-600':'#0891b2','teal-500':'#14b8a6','teal-600':'#0d9488','emerald-500':'#10b981','emerald-600':'#059669',
  'green-500':'#22c55e','green-600':'#16a34a','lime-500':'#84cc16','lime-600':'#65a30d','yellow-500':'#eab308','yellow-600':'#ca8a04',
  'amber-400':'#fbbf24','amber-500':'#f59e0b','amber-600':'#d97706','orange-500':'#f97316','orange-600':'#ea580c',
  'slate-600':'#475569','slate-700':'#334155','slate-800':'#1e293b','gray-600':'#4b5563','gray-700':'#374151','gray-800':'#1f2937',
  'zinc-600':'#52525b','zinc-700':'#3f3f46','zinc-800':'#27272a','neutral-600':'#52525b','neutral-700':'#404040','neutral-800':'#262626',
  'stone-600':'#57534e','stone-700':'#44403c',
};

/** Fallback gradient colors (when DB has no banners) */
export const DEFAULT_GRADIENT = {
  from: 'violet-600',
  via: 'indigo-600',
  to: 'indigo-700',
};

/** Resolve a Tailwind class name to hex, with fallback */
export function resolveColor(tailwindName: string, fallback = '#7c3aed'): string {
  return COLOR_MAP[tailwindName] || fallback;
}

/** Build inline gradient style from DB banner color names */
export function getGradientStyle(
  from: string,
  via: string | null,
  to: string,
) {
  const f = resolveColor(from);
  const v = via ? resolveColor(via) : f;
  const t = resolveColor(to);
  return { background: `linear-gradient(135deg, ${f}, ${v}, ${t})` };
}
