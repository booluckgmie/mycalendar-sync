export type Lang = 'en' | 'ms';
export const LANGS: Lang[] = ['en', 'ms'];
export const LANG_KEY = 'mycal2027:lang';

export function isLang(v: unknown): v is Lang {
  return v === 'en' || v === 'ms';
}

/** Replace {name} placeholders. */
export function fill(text: string, params?: Record<string, string | number>): string {
  return params ? text.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m)) : text;
}

export type Dict = Record<string, string>;

/**
 * English text is the key. A missing translation falls back to English, so a gap never breaks the UI.
 * Pure function so the feed function (no React) can use it too.
 */
export function translate(lang: Lang, dict: Dict, en: string, params?: Record<string, string | number>): string {
  return fill(lang === 'ms' ? dict[en] ?? en : en, params);
}
