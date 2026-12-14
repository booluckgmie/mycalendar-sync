/**
 * PETRONAS replacement leave — SERVER ONLY.
 * Never import this from client code: anything imported by the app ends up in the public JavaScript,
 * which would defeat the password. Only api/*.ts and tests import it.
 */
import type { CalEvent } from '../types.js';

const PET_LEAVE: Array<[number, number[]]> = [
  [1, [1, 22]], [2, [1, 5, 8, 9, 24]], [3, [10, 11]], [4, [30]], [5, [17, 20]], [6, [7, 8]],
  [8, [16, 31]], [9, [16]], [10, [28]], [12, [24, 31]],
];
const pad = (n: number) => String(n).padStart(2, '0');

export function petEvents(): CalEvent[] {
  return PET_LEAVE.flatMap(([m, days]) =>
    days.map((day): CalEvent => {
      const iso = `2027-${pad(m)}-${pad(day)}`;
      return { id: `pet-${iso}`, title: 'PETRONAS Replacement Leave', start: iso, end: iso, cat: 'petronas', states: 'ALL', note: 'PETRONAS (PET staff) replacement leave.' };
    }));
}

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}

/** Constant-time equality for two same-length byte arrays. */
function safeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

/** Compares digests, so neither the length nor the content of the password leaks through timing. */
export async function passwordMatches(input: unknown, secret: string | undefined): Promise<boolean> {
  if (!secret || typeof input !== 'string') return false;
  return safeEqual(await sha256(input), await sha256(secret));
}

/** Access token: HMAC of a fixed label keyed by the password. Changing the password invalidates every token. */
export async function accessToken(secret: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode('mycal2027:pet:v1')));
}

export async function tokenValid(token: unknown, secret: string | undefined): Promise<boolean> {
  if (!secret || typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) return false;
  return safeEqual(enc.encode(token), enc.encode(await accessToken(secret)));
}
