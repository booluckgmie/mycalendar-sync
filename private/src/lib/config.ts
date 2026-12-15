/**
 * Public address calendar apps use to reach the live feed.
 * Vercel puts login protection on deployment-specific *.vercel.app URLs, which Google/Apple
 * can't pass — so on those hosts (and on localhost) we always hand out the public production URL.
 * On a custom domain the current origin is already correct.
 */
export const PUBLIC_ORIGIN = 'https://mycalendar-sync.vercel.app';

export function feedOrigin(loc: { hostname: string; origin: string }): string {
  const h = loc.hostname;
  if (h === PUBLIC_ORIGIN.replace('https://', '')) return PUBLIC_ORIGIN;
  if (h.endsWith('.vercel.app') || h === 'localhost' || h.startsWith('127.') || h === '0.0.0.0') return PUBLIC_ORIGIN;
  return loc.origin;
}
