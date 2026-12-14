import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { setDateLocale } from '../lib/dates';
import { LANG_KEY, isLang, translate, type Lang } from './lang';
import { MS } from './ms';

interface Ctx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (en: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<Ctx>({ lang: 'en', setLang: () => undefined, t: (en, p) => translate('en', MS, en, p) });

/** ?lang=ms wins, then the saved choice, then the browser language (Malay → BM), else English. */
export function detectLang(search: string = location.search, stored: string | null = null, navLang: string = navigator.language): Lang {
  const q = new URLSearchParams(search).get('lang');
  if (isLang(q)) return q;
  if (isLang(stored)) return stored;
  return /^(ms|zsm)\b/i.test(navLang) ? 'ms' : 'en';
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    let stored: string | null = null;
    try { stored = localStorage.getItem(LANG_KEY); } catch { /* private mode */ }
    return detectLang(location.search, stored, navigator.language);
  });
  // Date formatting reads this module-level locale, so set it before children render.
  setDateLocale(lang);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(LANG_KEY, l); } catch { /* private mode */ }
  }, []);

  useEffect(() => { document.documentElement.lang = lang === 'ms' ? 'ms' : 'en'; }, [lang]);

  const value = useMemo<Ctx>(() => ({ lang, setLang, t: (en, p) => translate(lang, MS, en, p) }), [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useLang = () => useContext(I18nContext);
