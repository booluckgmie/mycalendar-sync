import type { CalEvent } from '../types';

export const PET_KEY = 'mycal2027p:pet';

export type UnlockResult =
  | { ok: true; token: string; events: CalEvent[] }
  | { ok: false; reason: 'wrong' | 'unavailable' | 'network' };

const isToken = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);

function cleanEvents(v: unknown): CalEvent[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((e): e is CalEvent => !!e && typeof e.id === 'string' && typeof e.start === 'string' && typeof e.end === 'string' && e.cat === 'petronas')
    .slice(0, 100);
}

async function read(res: Response): Promise<Record<string, unknown> | null> {
  try { return (await res.json()) as Record<string, unknown>; } catch { return null; } // HTML login page, etc.
}

/** Ask the server to check the password. The password is never stored. */
export async function unlockPet(password: string): Promise<UnlockResult> {
  try {
    const res = await fetch('/api/private/pet', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password }) });
    if (res.status === 401) return { ok: false, reason: 'wrong' };
    const body = await read(res);
    if (res.status === 503 || !body) return { ok: false, reason: 'unavailable' };
    if (res.ok && isToken(body.token)) return { ok: true, token: body.token, events: cleanEvents(body.events) };
    return { ok: false, reason: 'network' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

/** Re-check a saved token on page load. `invalid` means: forget it. `offline` means: keep it and try later. */
export async function restorePet(token: string): Promise<{ status: 'ok'; events: CalEvent[] } | { status: 'invalid' | 'offline' }> {
  if (!isToken(token)) return { status: 'invalid' };
  try {
    const res = await fetch(`/api/private/pet?pk=${token}`);
    if (res.status === 401) return { status: 'invalid' };
    const body = await read(res);
    if (res.ok && body) return { status: 'ok', events: cleanEvents(body.events) };
    return { status: 'offline' };
  } catch {
    return { status: 'offline' };
  }
}

export function savedToken(): string | null {
  try { const t = localStorage.getItem(PET_KEY); return isToken(t) ? t : null; } catch { return null; }
}
export function saveToken(t: string | null): void {
  try { if (t) localStorage.setItem(PET_KEY, t); else localStorage.removeItem(PET_KEY); } catch { /* private mode */ }
}
