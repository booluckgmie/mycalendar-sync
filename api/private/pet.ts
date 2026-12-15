import { accessToken, passwordMatches, petEvents, tokenValid } from '../../private/src/server/pet.js';

/**
 * PETRONAS replacement leave, behind a password.
 *   POST /api/private/pet   {"password": "…"}  → 200 {token, events} | 401
 *   GET  /api/private/pet?pk=<token>           → 200 {events}       | 401   (re-checks a saved token)
 * The password lives only in the PET_PASSWORD environment variable (Vercel → Settings → Environment Variables).
 */
const HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.PET_PASSWORD;
  if (!secret) return json({ error: 'not_configured' }, 503);
  let password: unknown;
  try { password = ((await request.json()) as { password?: unknown }).password; } catch { return json({ error: 'bad_request' }, 400); }
  if (typeof password !== 'string' || password.length > 200) return json({ error: 'bad_request' }, 400);
  if (!(await passwordMatches(password, secret))) {
    await sleep(700); // slows down guessing; a real lock-out would need shared storage
    return json({ error: 'wrong_password' }, 401);
  }
  return json({ token: await accessToken(secret), events: petEvents() });
}

export async function GET(request: Request): Promise<Response> {
  const secret = process.env.PET_PASSWORD;
  if (!secret) return json({ error: 'not_configured' }, 503);
  const pk = new URL(request.url).searchParams.get('pk');
  if (!(await tokenValid(pk, secret))) {
    await sleep(300);
    return json({ error: 'invalid_token' }, 401);
  }
  return json({ events: petEvents() });
}
