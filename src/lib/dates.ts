export const YEAR = 2027;
export type DateLang = 'en' | 'ms';
let locale = 'en-MY';
let dateLang: DateLang = 'en';
/** Set by the language provider; all display formatting follows it. */
export function setDateLocale(lang: DateLang): void {
  dateLang = lang;
  locale = lang === 'ms' ? 'ms-MY' : 'en-MY';
}

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_MS = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
export const monthName = (i: number): string => (dateLang === 'ms' ? MONTHS_MS : MONTHS_EN)[i];
/** Sunday-first single letters: S M T W T F S / A I S R K J S. */
export const dowShort = (): string[] => (dateLang === 'ms' ? ['A', 'I', 'S', 'R', 'K', 'J', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S']);

const pad = (n: number) => String(n).padStart(2, '0');

/** All date math is done in UTC so results never depend on the viewer's timezone. */
export function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toIso(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function isoOf(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad(monthIndex + 1)}-${pad(day)}`;
}

export function addDays(iso: string, n: number): string {
  const d = parseIso(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toIso(d);
}

export function dow(iso: string): number {
  return parseIso(iso).getUTCDay();
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseIso(b).getTime() - parseIso(a).getTime()) / 86_400_000);
}

export function expandRange(start: string, end: string): string[] {
  const out: string[] = [];
  for (let cur = start; cur <= end; cur = addDays(cur, 1)) out.push(cur);
  return out;
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

export function isIsoDate(v: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && toIso(parseIso(v)) === v;
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }, lang?: DateLang): string {
  return new Intl.DateTimeFormat(lang ? (lang === 'ms' ? 'ms-MY' : 'en-MY') : locale, { ...opts, timeZone: 'UTC' }).format(parseIso(iso));
}

export function formatRange(start: string, end: string): string {
  return start === end ? start : `${start} → ${end}`;
}

/** Today's calendar date in Malaysia (UTC+8), as ISO. */
export function todayInMalaysia(now: Date = new Date()): string {
  return toIso(new Date(now.getTime() + 8 * 3_600_000));
}
