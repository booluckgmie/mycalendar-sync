import { useMemo } from 'react';
import { groupOf, weekendDays } from '../data/states';
import { buildDateLookup } from '../lib/events';
import { formatRange } from '../lib/dates';
import { CAT_META } from '../lib/events';
import type { CalEvent, TemplateId } from '../types';
import { useLang } from '../i18n';
import { MonthGrid } from './MonthGrid';

interface Props {
  owner: string;
  state: string;
  template: TemplateId;
  events: CalEvent[];
}

export function PrintSheet({ owner, state, template, events }: Props) {
  const { t } = useLang();
  const dateMap = useMemo(() => buildDateLookup(events), [events]);
  const weekend = weekendDays(state);
  const group = groupOf(state);
  return (
    <div className={`sheet tpl-${template}`} id="printable-sheet">
      <div className="sheet-banner">
        <div>
          <div className="sheet-h1">{owner.trim() || t('My 2027 Schedule')}</div>
          <div className="sheet-meta">{state} · {t('Malaysia 2027 Holidays, KPM School Calendar & Personal Milestones')}</div>
        </div>
        <div className="sheet-year-wrap">
          <div className="sheet-year">2027</div>
          <div className="sheet-badge">{t('Group {g}', { g: group })} · {t(group === 'A' ? 'Fri–Sat' : 'Sat–Sun')}</div>
        </div>
      </div>
      <div className="print-months-grid">
        {Array.from({ length: 12 }, (_, m) => <MonthGrid key={m} monthIndex={m} dateMap={dateMap} weekend={weekend} variant="print" />)}
      </div>
      <div className="field-label" style={{ marginTop: 14 }}>{t('Selected 2027 holidays, KPM school dates & personal milestones')}</div>
      <table className="print-table">
        <thead>
          <tr><th style={{ width: 155 }}>{t('Date')}</th><th>{t('Event / holiday / school break')}</th><th style={{ width: 140 }}>{t('Category')}</th><th>{t('Notes')}</th></tr>
        </thead>
        <tbody>
          {events.length === 0 && <tr><td colSpan={4}>{t('No active events selected.')}</td></tr>}
          {events.map((ev) => (
            <tr key={ev.id}>
              <td className="mono" style={{ fontSize: 11 }}>{formatRange(ev.start, ev.end)}</td>
              <td><strong>{ev.title}</strong></td>
              <td>{t(CAT_META[ev.cat].label)}</td>
              <td>{ev.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="print-notes-box">
        <strong>{t('Personal notes & reminders:')}</strong> {t('Religious holiday dates (Aidilfitri, Aidiladha, Awal Muharram, Maulidur Rasul) and state replacement holidays are subject to official Malaysian government & KPM announcements.')}
      </div>
    </div>
  );
}
