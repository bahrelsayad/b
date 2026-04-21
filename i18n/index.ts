/* ══════════════════════════════════════════════════════════
   BICO — i18n Configuration
   Arabic (RTL) as default, English (LTR) as alternate.
   ══════════════════════════════════════════════════════════ */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './ar.json';
import en from './en.json';

const STORED_LANG_KEY = 'bico_language';
const DEFAULT_LANG = 'ar';

/** Get initial language from localStorage or browser setting */
function getInitialLang(): string {
  try {
    const stored = localStorage.getItem(STORED_LANG_KEY);
    if (stored === 'ar' || stored === 'en') return stored;
  } catch { /* localStorage unavailable */ }

  const browserLang = navigator.language?.slice(0, 2);
  return browserLang === 'en' ? 'en' : DEFAULT_LANG;
}

const initialLang = getInitialLang();

i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: initialLang,
  fallbackLng: DEFAULT_LANG,
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

/* ── Persist language changes ── */
i18n.on('languageChanged', (lng: string) => {
  try {
    localStorage.setItem(STORED_LANG_KEY, lng);
  } catch { /* ignore */ }
});

/* ── Export RTL helper ── */
export function isRTL(lng?: string): boolean {
  const current = lng ?? i18n.language;
  return current === 'ar';
}

export { STORED_LANG_KEY };
export default i18n;
