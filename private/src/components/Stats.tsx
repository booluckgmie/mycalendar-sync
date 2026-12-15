import { useMemo } from 'react';
import { BASE_EVENTS } from '../data/events';
import { weekendLabel } from '../data/states';
import { expandRange, formatDate } from '../lib/dates';
import { appliesTo, holidaysFor } from '../lib/events';
import { naturalStats, planLeave } from '../lib/planner';
import { useLang } from '../i18n';
import type { CalEvent, Category } from '../types';

export function Stats({ state, planCats, custom, pet }: { state: string; planCats: Category[]; custom: CalEvent[]; pet: CalEvent[] }) {
  const { t } = useLang();
  const s = useMemo(() => {
    const holidays = holidaysFor(state).length;
    const schoolDays = new Set(
      BASE_EVENTS.filter((e) => e.cat === 'school' && e.start !== e.end && appliesTo(e, state)).flatMap((e) => expandRange(e.start, e.end)),
    ).size;
    const opts = { cats: planCats, custom, pet };
    const nat = naturalStats(state, opts);
    const plan = planLeave(state, 10, opts);
    return { holidays, schoolDays, nat, plan };
  }, [state, planCats, custom, pet]);

  const tiles: [string, string, string][] = [
    [String(s.holidays), t('public holidays'), t('Weekend: {w}', { w: t(weekendLabel(state)) })],
    [String(s.schoolDays), t('school-break days'), t('KPM term breaks')],
    [t('{n}d', { n: s.nat.longestStreak }), t('longest natural break'), t('from {date}', { date: formatDate(s.nat.longestStart) })],
    [`${s.nat.longWeekends}`, t('long weekends'), t('3+ days, no leave needed')],
    [t('{n}d', { n: s.plan.totalDaysOff }), t('off for 10 leave days'), t('{x}× return', { x: (s.plan.totalDaysOff / Math.max(1, s.plan.leaveUsed)).toFixed(1) })],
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
