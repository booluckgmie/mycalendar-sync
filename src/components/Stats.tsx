import { useMemo } from 'react';
import { BASE_EVENTS } from '../data/events';
import { weekendLabel } from '../data/states';
import { expandRange, formatDate } from '../lib/dates';
import { appliesTo, holidaysFor } from '../lib/events';
import { naturalStats, planLeave } from '../lib/planner';
import type { CalEvent, Category } from '../types';

export function Stats({ state, planCats, custom }: { state: string; planCats: Category[]; custom: CalEvent[] }) {
  const s = useMemo(() => {
    const holidays = holidaysFor(state).length;
    const schoolDays = new Set(
      BASE_EVENTS.filter((e) => e.cat === 'school' && e.start !== e.end && appliesTo(e, state)).flatMap((e) => expandRange(e.start, e.end)),
    ).size;
    const opts = { cats: planCats, custom };
    const nat = naturalStats(state, opts);
    const plan = planLeave(state, 10, opts);
    return { holidays, schoolDays, nat, plan };
  }, [state, planCats, custom]);

  const tiles: [string, string, string][] = [
    [String(s.holidays), 'public holidays', `Weekend: ${weekendLabel(state)}`],
    [String(s.schoolDays), 'school-break days', 'KPM term breaks'],
    [`${s.nat.longestStreak}d`, 'longest natural break', `from ${formatDate(s.nat.longestStart)}`],
    [`${s.nat.longWeekends}`, 'long weekends', '3+ days, no leave needed'],
    [`${s.plan.totalDaysOff}d`, 'off for 10 leave days', `${(s.plan.totalDaysOff / Math.max(1, s.plan.leaveUsed)).toFixed(1)}× return`],
  ];

  return (
    <div className="stats-strip">
      {tiles.map(([v, l, sub]) => (
        <div key={l} className="stat-tile">
          <strong>{v}</strong>
          <span>{l}</span>
          <em>{sub}</em>
        </div>
      ))}
    </div>
  );
}
