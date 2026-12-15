import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GET as petGet, POST as petPost } from '../../api/private/pet';
import { GET as calGet } from '../../api/private/calendar';
import { accessToken, passwordMatches, petEvents, tokenValid } from '../../private/src/server/pet';
import { buildFeedUrlQuery } from '../../private/src/lib/feed';

const SECRET = 'test-secret-only-for-vitest';
const post = (body: unknown, raw = false) => petPost(new Request('http://x/api/pet', { method: 'POST', body: raw ? (body as string) : JSON.stringify(body) }));

beforeEach(() => { process.env.PET_PASSWORD = SECRET; });
afterEach(() => { delete process.env.PET_PASSWORD; });

describe('PETRONAS password gate (server)', () => {
  it('compares passwords and tokens strictly', async () => {
    expect(await passwordMatches(SECRET, SECRET)).toBe(true);
    expect(await passwordMatches('nope', SECRET)).toBe(false);
    expect(await passwordMatches('', SECRET)).toBe(false);
    expect(await passwordMatches(SECRET, undefined)).toBe(false);
    const tok = await accessToken(SECRET);
    expect(tok).toMatch(/^[0-9a-f]{64}$/);
    expect(await tokenValid(tok, SECRET)).toBe(true);
    expect(await tokenValid(tok.replace(/.$/, tok.endsWith('0') ? '1' : '0'), SECRET)).toBe(false);
    expect(await tokenValid(tok, 'another')).toBe(false);
    expect(await tokenValid(null, SECRET)).toBe(false);
    expect(await tokenValid(tok, undefined)).toBe(false);
  });

  it('POST: right password returns token + 20 events, wrong one nothing', async () => {
    const ok = await post({ password: SECRET });
    expect(ok.status).toBe(200);
    expect(ok.headers.get('cache-control')).toBe('no-store');
    const body = await ok.json();
    expect(body.events).toHaveLength(20);
    expect(body.token).toBe(await accessToken(SECRET));
    const bad = await post({ password: 'wrong' });
    expect(bad.status).toBe(401);
    expect(JSON.stringify(await bad.json())).not.toContain('2027');
    expect((await post('not json', true)).status).toBe(400);
    expect((await post({ password: 123 })).status).toBe(400);
  });

  it('is switched off (503) until PET_PASSWORD is set', async () => {
    delete process.env.PET_PASSWORD;
    expect((await post({ password: 'x' })).status).toBe(503);
    expect((await petGet(new Request('http://x/api/pet?pk=' + 'a'.repeat(64)))).status).toBe(503);
  });

  it('GET re-checks a saved token', async () => {
    const tok = await accessToken(SECRET);
    const ok = await petGet(new Request(`http://x/api/pet?pk=${tok}`));
    expect(ok.status).toBe(200);
    expect((await ok.json()).events).toHaveLength(20);
    expect((await petGet(new Request('http://x/api/pet?pk=deadbeef'))).status).toBe(401);
    expect((await petGet(new Request('http://x/api/pet'))).status).toBe(401);
  });

  it('feed contains PETRONAS leave only with a valid token', async () => {
    const tok = await accessToken(SECRET);
    const feed = async (q: string) => calGet(new Request(`http://x/api/calendar.ics?${q}`));
    const without = await feed('state=Selangor&cats=petronas');
    expect(await without.text()).not.toContain('PETRONAS Replacement Leave');
    const bad = await feed(`state=Selangor&cats=petronas&pk=${'0'.repeat(64)}`);
    expect(await bad.text()).not.toContain('PETRONAS Replacement Leave');
    const good = await feed(`state=Selangor&cats=petronas&pk=${tok}`);
    const text = await good.text();
    expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(20);
    expect(good.headers.get('cache-control')).toContain('no-store');
    expect(without.headers.get('cache-control')).toContain('public');
  });

  it('feed links only carry PETRONAS when a token is present', () => {
    const base = { state: 'Selangor', plan: ['public' as const], exclude: [] };
    expect(buildFeedUrlQuery({ ...base, cats: ['public', 'petronas'] })).not.toContain('petronas');
    expect(buildFeedUrlQuery({ ...base, cats: ['public', 'petronas'] })).not.toContain('pk=');
    const withPk = buildFeedUrlQuery({ ...base, cats: ['public', 'petronas'], pk: 'a'.repeat(64) });
    expect(withPk).toContain('petronas');
    expect(withPk).toContain('pk=');
  });

  it('has 20 distinct 2027 dates', () => {
    const ev = petEvents();
    expect(new Set(ev.map((e) => e.start)).size).toBe(20);
    expect(ev.every((e) => e.start.startsWith('2027-') && e.cat === 'petronas')).toBe(true);
  });
});
