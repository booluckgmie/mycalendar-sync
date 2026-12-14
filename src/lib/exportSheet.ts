import { groupOf, weekendLabel } from '../data/states.js';
import { CAT_META } from './events.js';
import { dow } from './dates.js';
import { buildXlsx, type Sheet } from './xlsx.js';
import type { CalEvent } from '../types.js';

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The printable sheet's table as an Excel workbook: every active event, plus a short summary. */
export function buildSheetXlsx(owner: string, state: string, events: CalEvent[]): Uint8Array<ArrayBuffer> {
  const rows = [...events].sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
  const eventsSheet: Sheet = {
    name: 'Events 2027',
    columns: [{ header: 'Start', width: 18 }, { header: 'End', width: 18 }, { header: 'Day', width: 7 }, { header: 'Event', width: 52 }, { header: 'Category', width: 34 }, { header: 'Notes', width: 70 }],
    rows: rows.map((e) => [{ date: e.start }, { date: e.end }, DAY[dow(e.start)], e.title, CAT_META[e.cat].label, e.note]),
  };
  const counts = new Map<string, number>();
  for (const e of rows) counts.set(CAT_META[e.cat].label, (counts.get(CAT_META[e.cat].label) ?? 0) + 1);
  const summary: Sheet = {
    name: 'Summary',
    columns: [{ header: 'Item', width: 38 }, { header: 'Value', width: 40 }],
    rows: [
      ['Calendar', owner.trim() || 'My 2027 Schedule'],
      ['State', state],
      ['School group', `Group ${groupOf(state)}`],
      ['Weekend', weekendLabel(state)],
      ['Events listed', rows.length],
      ...[...counts].map(([k, v]): [string, number] => [k, v]),
      ['Note', 'Religious holiday dates are subject to official government announcements.'],
    ],
  };
  return buildXlsx([eventsSheet, summary]);
}

export function sheetFileName(state: string): string {
  return `mycal-2027-${state.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.xlsx`;
}
