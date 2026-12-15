import { buildFeed, parseFeedParams } from '../../private/src/lib/feed.js';
import { petEvents, tokenValid } from '../../private/src/server/pet.js';

/**
 * Vercel Function — subscribable iCalendar feed.
 *   /api/private-calendar.ics?state=Selangor&cats=public,school&x=ph-nuzul,ph-ny
 * Rewritten from /api/private-calendar.ics in vercel.json. Pure function of the query string: no storage,
 * no secrets, and personal dates never leave the browser.
 */
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const params = parseFeedParams(url.searchParams);
  // PETRONAS leave is included only for a valid access token (see api/private/pet.ts)
  const pet = params.cats.includes('petronas') && (await tokenValid(params.pk, process.env.PET_PASSWORD)) ? petEvents() : [];
  const ics = buildFeed(params, pet);
  if (!ics) {
    return new Response('Unknown state. Use e.g. ?state=Selangor', { status: 400, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  const disposition = url.searchParams.get('dl') === '1' ? 'attachment' : 'inline';
  return new Response(ics, {
    status: 200,
    headers: {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': `${disposition}; filename="mycal-2027.ics"`,
      // responses that carry PETRONAS leave are never cached, so a changed password takes effect at once
      'cache-control': pet.length ? 'private, no-store' : 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
