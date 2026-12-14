import type { Bridge } from './planner.js';

interface Idea { title: string; why: string }

export const ALL_IDEAS = (): Idea[] => [...SHORT, ...MEDIUM, ...LONG];

const SHORT: Idea[] = [
  { title: 'Langkawi island hop', why: 'Duty-free shopping, mangrove tours and a cable-car view.' },
  { title: 'Penang food crawl', why: 'Char kuey teow, assam laksa and street art in George Town.' },
  { title: 'Cameron Highlands escape', why: 'Cool air, tea estates and strawberry farms.' },
  { title: 'Ipoh cave temples & white coffee', why: 'Easy drive, great kopitiam breakfasts.' },
  { title: 'Tioman beach reset', why: 'Snorkelling and zero-traffic beach days.' },
  { title: 'Melaka heritage walk', why: 'Jonker Street, river cruise and Peranakan food.' },
];
const MEDIUM: Idea[] = [
  { title: 'Kota Kinabalu + Kinabalu Park', why: 'Island hopping and a sunrise above the clouds.' },
  { title: 'Bangkok or Singapore city break', why: 'Short flight, big food scene.' },
  { title: 'Kuching & Bako National Park', why: 'Proboscis monkeys and Sarawak laksa.' },
];
const LONG: Idea[] = [
  { title: 'Japan or Korea road-trip', why: 'A full week unlocks Kyoto or Jeju without rushing.' },
  { title: 'Vietnam north-to-south', why: 'Hanoi, Hoi An and Saigon on one itinerary.' },
  { title: 'Bali + Nusa Penida', why: 'Temples, surf and cliffs in one loop.' },
];

export function ideasFor(b: Bridge, seed = 0): Idea {
  const pool = b.length >= 9 ? LONG : b.length >= 6 ? MEDIUM : SHORT;
  return pool[Math.abs(seed) % pool.length];
}
