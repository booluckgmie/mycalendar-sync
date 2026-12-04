import { BASE_EVENTS } from '../data/events.js';
import { weekendDays } from '../data/states.js';
import type { CalEvent } from '../types.js';
import { YEAR, addDays, daysBetween, dow, expandRange, formatDate } from './dates.js';

export interface Bridge {
  start: string;
  end: string;
  /** Total consecutive days off, including leave days. */
  length: number;
  /** Working days you must take as leave. */
  cost: number;
  leaveDates: string[];
  /** Public holidays inside the break. */
  holidays: string[];
}

export interface Plan {
  breaks: Bridge[];
  leaveUsed: number;
  totalDaysOff: number;
  leaveDates: string[];
}

export const MIN_BREAK_LENGTH = 4;
export const MAX_BREAK_LENGTH = 17;

function holidayMap(state: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const ev of BASE_EVENTS) {
    if (ev.cat !== 'public' || !(ev.states === 'ALL' || ev.states.includes(state))) continue;
    for (const d of expandRange(ev.start, ev.end)) map.set(d, [...(map.get(d) ?? []), ev.title]);
  }
  return map;
}

/** Predicate: is this date already a day off (weekend or public holiday) in the state? */
export function makeOffDay(state: string): (iso: string) => boolean {
  const weekend = new Set(weekendDays(state));
  const holidays = holidayMap(state);
  return (iso) => weekend.has(dow(iso)) || holidays.has(iso);
}

/**
 * Every maximal run of days off that can be created by taking `cost` workdays of leave
 * (1..maxCost), where the run is bounded by days that are already off.
 */
export function findBridges(state: string, maxCost = 5): Bridge[] {
  const isOff = makeOffDay(state);
  const holidays = holidayMap(state);
  const first = `${YEAR}-01-01`;
  const last = `${YEAR}-12-31`;
  const dayCount = daysBetween(first, last) + 1;
  const days = Array.from({ length: dayCount }, (_, i) => addDays(first, i));

  const starts = days.filter((d) => isOff(d) && !isOff(addDays(d, -1)));
  const out: Bridge[] = [];
  for (const s of starts) {
    const leaveDates: string[] = [];
    const hol: string[] = [];
    for (let i = 0; i < MAX_BREAK_LENGTH; i++) {
      const d = addDays(s, i);
      if (d > last) break;
      if (isOff(d)) {
        const names = holidays.get(d);
        if (names) for (const n of names) if (!hol.includes(n)) hol.push(n);
        const next = addDays(d, 1);
        // a window must end on a day off whose following day is a workday
        if (!isOff(next) && leaveDates.length > 0 && leaveDates.length <= maxCost && i + 1 >= MIN_BREAK_LENGTH) {
          out.push({ start: s, end: d, length: i + 1, cost: leaveDates.length, leaveDates: [...leaveDates], holidays: [...hol] });
        }
      } else {
        leaveDates.push(d);
        if (leaveDates.length > maxCost) break;
      }
    }
  }
  return out;
}

/**
 * Best set of non-overlapping breaks for a leave budget (dynamic programming):
 * maximise total consecutive days off, break ties by using fewer leave days.
 */
export function planLeave(state: string, budget: number): Plan {
  const candidates = findBridges(state, Math.min(budget, 5)).sort((a, b) => a.start.localeCompare(b.start));
  const n = candidates.length;
  const nextFree = candidates.map((c) => {
    let j = candidates.findIndex((o) => o.start > c.end);
    if (j === -1) j = n;
    return j;
  });
  type Cell = { value: number; used: number; picks: number[] };
  const memo = new Map<string, Cell>();
  const best = (i: number, left: number): Cell => {
    if (i >= n || left <= 0) return { value: 0, used: 0, picks: [] };
    const key = `${i}:${left}`;
    const hit = memo.get(key);
    if (hit) return hit;
    let res = best(i + 1, left);
    const c = candidates[i];
    if (c.cost <= left) {
      const rest = best(nextFree[i], left - c.cost);
      const value = rest.value + c.length;
      const used = rest.used + c.cost;
      if (value > res.value || (value === res.value && used < res.used)) res = { value, used, picks: [i, ...rest.picks] };
    }
    memo.set(key, res);
    return res;
  };
  const r = best(0, budget);
  const breaks = r.picks.map((i) => candidates[i]);
  return {
    breaks,
    leaveUsed: breaks.reduce((s, b) => s + b.cost, 0),
    totalDaysOff: breaks.reduce((s, b) => s + b.length, 0),
    leaveDates: breaks.flatMap((b) => b.leaveDates),
  };
}

export function bridgeLabel(b: Bridge): string {
  const leave = b.leaveDates.map((d) => formatDate(d)).join(' & ');
  return `${b.length}-day break for ${b.cost} leave day${b.cost > 1 ? 's' : ''} (${leave})`;
}

/** Computed "1-Day Leave Tip" events for the Leave Combo category. */
export function leaveTipEvents(state: string): CalEvent[] {
  return findBridges(state, 1).map((b) => {
    const d = b.leaveDates[0];
    return {
      id: `lv-${d}`,
      title: `1-Day Leave Tip: ${b.length}-Day Break (Take ${formatDate(d, { weekday: 'short', day: 'numeric', month: 'short' })})`,
      start: d,
      end: d,
      cat: 'leave' as const,
      states: 'ALL' as const,
      note: `${formatDate(b.start)} → ${formatDate(b.end)}${b.holidays.length ? ` · includes ${b.holidays.join(', ')}` : ''}.`,
    };
  });
}

/** Longest natural run of days off (no leave) and how many 3+ day long weekends exist. */
export function naturalStats(state: string): { longestStreak: number; longestStart: string; longWeekends: number } {
  const isOff = makeOffDay(state);
  let best = 0;
  let bestStart = `${YEAR}-01-01`;
  let long = 0;
  let run = 0;
  let runStart = `${YEAR}-01-01`;
  const flush = () => {
    if (run > best) { best = run; bestStart = runStart; }
    if (run >= 3) long++;
    run = 0;
  };
  for (let d = `${YEAR}-01-01`; d <= `${YEAR}-12-31`; d = addDays(d, 1)) {
    if (isOff(d)) { if (run === 0) runStart = d; run++; } else flush();
  }
  flush();
  return { longestStreak: best, longestStart: bestStart, longWeekends: long };
}
