import { groupOf, weekendLabel } from '../data/states.js';
import { CAT_META } from './events.js';
import { dow } from './dates.js';
import { buildXlsx, type Sheet } from './xlsx.js';
import type { CalEvent } from '../types.js';

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The printable sheet's table as an Excel workbook: every active event, plus a short summary. */
export type Tr = (en: string, params?: Record<string, string | number>) => string;
const same: Tr = (en, p) => (p ? en.replace(/\{(\w+)\}/g, (m, k) => String(p[k] ?? m)) : en);

export function buildSheetXlsx(owner: string, state: string, events: CalEvent[], t: Tr = same): Uint8Array<ArrayBuffer> {
  const rows = [...events].sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
  const eventsSheet: Sheet = {
    name: t('Events 2027'),
    columns: [{ header: t('Start'), width: 18 }, { header: t('End'), width: 18 }, { header: t('Day'), width: 7 }, { header: t('Event'), width: 52 }, { header: t('Category'), width: 34 }, { header: t('Notes'), width: 70 }],
    rows: rows.map((e) => [{ date: e.start }, { date: e.end }, t(DAY[dow(e.start)]), e.title, t(CAT_META[e.cat].label), e.note]),
  };
  const counts = new Map<string, number>();
  for (const e of rows) counts.set(t(CAT_META[e.cat].label), (counts.get(t(CAT_META[e.cat].label)) ?? 0) + 1);
  const summary: Sheet = {
    name: t('Summary'),
    columns: [{ header: t('Item'), width: 38 }, { header: t('Value'), width: 40 }],
    rows: [
      [t('Calendar'), owner.trim() || t('My 2027 Schedule')],
      [t('State'), state],
      [t('School group'), t('Group {g}', { g: groupOf(state) })],
      [t('Weekend'), t(weekendLabel(state))],
      [t('Events listed'), rows.length],
      ...[...counts].map(([k, v]): [string, number] => [k, v]),
      [t('Note'), t('Religious holiday dates are subject to official government announcements.')],
    ],
  };
  return buildXlsx([eventsSheet, summary]);
}

export function sheetFileName(state: string): string {
  return `mycal-2027-${state.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.xlsx`;
}
