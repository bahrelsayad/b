/* ══════════════════════════════════════════════════════════
   BICO — Store Theme Utilities
   Default theme, hex-to-hsl converter, CSS var injector
   ══════════════════════════════════════════════════════════ */

/** Store theme colors — used by StoreThemeProvider & admin settings */
export interface StoreThemeColors {
  primary: string;        // HSL "174 62% 38%" format
  secondary: string;
  accent: string;
  background: string;
  foreground: string;
  card: string;
  cardForeground: string;
  muted: string;
  mutedForeground: string;
  border: string;
  radius: string;         // "0.625rem"
}

/** Default Bico store theme (teal + gold) */
export const DEFAULT_STORE_THEME: StoreThemeColors = {
  primary: '174 62% 38%',
  secondary: '210 20% 94%',
  accent: '42 95% 55%',
  background: '210 20% 98%',
  foreground: '210 50% 10%',
  card: '0 0% 100%',
  cardForeground: '210 50% 10%',
  muted: '210 15% 93%',
  mutedForeground: '210 10% 45%',
  border: '210 20% 90%',
  radius: '0.625rem',
};

/* ── Dark mode overrides ── */
export const DARK_STORE_THEME: Partial<StoreThemeColors> = {
  background: '222 47% 8%',
  foreground: '210 20% 92%',
  card: '222 47% 12%',
  cardForeground: '210 20% 92%',
  secondary: '217 32% 17%',
  muted: '217 32% 17%',
  mutedForeground: '215 20% 65%',
  border: '217 32% 22%',
};

/* ── Settings keys stored in Supabase ── */
export const STORE_THEME_SETTINGS_KEYS = [
  'store_theme_primary',
  'store_theme_secondary',
  'store_theme_accent',
  'store_theme_radius',
  'store_dark_mode',
] as const;

/** Convert hex (#rrggbb) to HSL "h s% l%" string */
export function hexToHsl(hex: string): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16) / 255;
  const g = parseInt(h.substring(2, 4), 16) / 255;
  const b = parseInt(h.substring(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let s = 0;
  let hue = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: hue = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: hue = ((b - r) / d + 2) / 6; break;
      case b: hue = ((r - g) / d + 4) / 6; break;
    }
  }
  return `${Math.round(hue * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

/** Generate lighter/darker variants of an HSL color */
export function hslVariant(hsl: string, lightnessDelta: number): string {
  const [h, s, l] = hsl.split(' ');
  const newL = Math.max(0, Math.min(100, parseFloat(l) + lightnessDelta));
  return `${h} ${s} ${Math.round(newL)}%`;
}

/** Inject store theme CSS variables onto an element */
export function injectStoreThemeVars(
  el: HTMLElement,
  theme: StoreThemeColors,
  dark = false,
) {
  const darkOverrides = dark ? DARK_STORE_THEME : {};
  const merged = { ...theme, ...darkOverrides };

  el.style.setProperty('--store-primary', merged.primary);
  el.style.setProperty('--store-secondary', merged.secondary);
  el.style.setProperty('--store-accent', merged.accent);
  el.style.setProperty('--store-background', merged.background);
  el.style.setProperty('--store-foreground', merged.foreground);
  el.style.setProperty('--store-card', merged.card);
  el.style.setProperty('--store-card-foreground', merged.cardForeground);
  el.style.setProperty('--store-muted', merged.muted);
  el.style.setProperty('--store-muted-foreground', merged.mutedForeground);
  el.style.setProperty('--store-border', merged.border);
  el.style.setProperty('--store-radius', merged.radius);

  // Derived: foreground on primary (auto white/black)
  el.style.setProperty('--store-primary-foreground', '0 0% 100%');
  el.style.setProperty('--store-accent-foreground', '210 50% 10%');

  // Derived from primary for hover/focus
  el.style.setProperty('--store-primary-hover', hslVariant(merged.primary, -5));
  el.style.setProperty('--store-ring', merged.primary);

  // Dark mode class
  if (dark) {
    el.classList.add('store-dark');
  } else {
    el.classList.remove('store-dark');
  }
}

/**
 * Parse Supabase settings key-value pairs into a StoreThemeColors object.
 * Only overwrites keys that exist in the settings.
 */
export function parseThemeFromSettings(
  settings: { key: string; value: string }[],
): Partial<StoreThemeColors> {
  const map: Record<string, keyof StoreThemeColors> = {
    store_theme_primary: 'primary',
    store_theme_secondary: 'secondary',
    store_theme_accent: 'accent',
    store_theme_radius: 'radius',
  };
  const result: Partial<StoreThemeColors> = {};
  for (const s of settings) {
    const field = map[s.key];
    if (field) {
      // Accept HSL format directly, or convert hex
      const val = s.value.trim();
      if (val.includes('%')) {
        (result as Record<string, string>)[field] = val;
      } else {
        (result as Record<string, string>)[field] = hexToHsl(val);
      }
    }
  }
  return result;
}

/** Find if dark mode is enabled in settings */
export function isDarkModeEnabled(
  settings: { key: string; value: string }[],
): boolean {
  const entry = settings.find(s => s.key === 'store_dark_mode');
  return entry?.value === 'true';
}
