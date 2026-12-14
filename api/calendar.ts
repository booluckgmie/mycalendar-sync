import { buildFeed, parseFeedParams } from '../src/lib/feed.js';

/**
 * Vercel Function — subscribable iCalendar feed.
 *   /api/calendar.ics?state=Selangor&cats=public,school&x=ph-nuzul,ph-ny
 * Rewritten from /api/calendar.ics in vercel.json. Pure function of the query string: no storage,
 * no secrets, and personal dates never leave the browser.
 */
export function GET(request: Request): Response {
  const url = new URL(request.url);
  const params = parseFeedParams(url.searchParams);
  const ics = buildFeed(params);
  if (!ics) {
    return new Response('Unknown state. Use e.g. ?state=Selangor', { status: 400, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  const disposition = url.searchParams.get('dl') === '1' ? 'attachment' : 'inline';
  return new Response(ics, {
    status: 200,
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': `${disposition}; filename="mycal-2027.ics"`,
      'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
