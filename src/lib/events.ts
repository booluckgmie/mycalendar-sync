import { BASE_EVENTS } from '../data/events.js';
import type { CalEvent, Category, CategoryToggles } from '../types.js';
import { expandRange } from './dates.js';
import { leaveTipEvents } from './planner.js';

export const CAT_META: Record<Category, { label: string; short: string }> = {
  public: { label: 'Public Holiday', short: 'Public' },
  school: { label: 'KPM School Break', short: 'School' },
  'kpm-extra': { label: 'Cuti Tambahan KPM', short: 'KPM extra' },
  leave: { label: 'Leave Combo', short: 'Leave' },
  petronas: { label: 'PETRONAS Replacement Leave (PET staff)', short: 'PETRONAS' },
  personal: { label: 'Personal Date', short: 'Personal' },
};

export const ALL_CATEGORIES: Category[] = ['public', 'school', 'kpm-extra', 'leave', 'petronas', 'personal'];

export const DEFAULT_TOGGLES: CategoryToggles = { public: true, school: true, 'kpm-extra': true, leave: true, petronas: false, personal: true };

export function appliesTo(ev: CalEvent, state: string): boolean {
  return ev.states === 'ALL' || ev.states.includes(state);
}

/** Public holidays that apply to one state. */
export function holidaysFor(state: string): CalEvent[] {
  return BASE_EVENTS.filter((e) => e.cat === 'public' && appliesTo(e, state));
}

/** PETRONAS leave that lands on a public holiday for this state says so in its note (it stays a separate event). */
function withOverlapNotes(events: CalEvent[], state: string): CalEvent[] {
  const holidays = events.filter((e) => e.cat === 'public' && appliesTo(e, state));
  return events.map((e) => {
    if (e.cat !== 'petronas') return e;
    const same = holidays.filter((h) => h.start <= e.start && e.start <= h.end).map((h) => h.title);
    return same.length ? { ...e, note: `${e.note} Same day as: ${same.join(', ')}.` } : e;
  });
}

/** Static data + computed leave tips + user's personal dates, for one state. */
export function getAllEvents(state: string, custom: CalEvent[] = [], planCats?: Category[]): CalEvent[] {
  return [...withOverlapNotes(BASE_EVENTS, state), ...leaveTipEvents(state, { cats: planCats, custom }), ...custom];
}

export interface FilterOptions {
  state: string;
  toggles: CategoryToggles;
  query?: string;
  custom?: CalEvent[];
  /** categories the Smart Leave Planner counts as days off */
  planCats?: Category[];
}

export function filterEvents({ state, toggles, query = '', custom = [], planCats }: FilterOptions): CalEvent[] {
  const q = query.trim().toLowerCase();
  return getAllEvents(state, custom, planCats)
    .filter((ev) => toggles[ev.cat] && appliesTo(ev, state) && (!q || `${ev.title} ${ev.note} ${ev.start}`.toLowerCase().includes(q)))
    .sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
}

export function buildDateLookup(events: CalEvent[]): Map<string, CalEvent[]> {
  const map = new Map<string, CalEvent[]>();
  for (const ev of events) {
    for (const d of expandRange(ev.start, ev.end)) {
      const list = map.get(d);
      if (list) list.push(ev);
      else map.set(d, [ev]);
    }
  }
  return map;
}

export function eventSpansDate(ev: CalEvent, iso: string): boolean {
  return ev.start <= iso && iso <= ev.end;
}
