import { DATA_UPDATED } from '../data/events.js';
import type { CalEvent } from '../types.js';
import { addDays } from './dates.js';

/** RFC 5545 §3.3.11 TEXT escaping. */
export function escapeText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

const encoder = new TextEncoder();

/** RFC 5545 §3.1 line folding: max 75 octets per line, never splitting a multi-byte character. */
export function foldLine(line: string): string {
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let cur = '';
  let curBytes = 0;
  let limit = 75;
  for (const ch of line) {
    const b = encoder.encode(ch).length;
    if (curBytes + b > limit) {
      parts.push(cur);
      cur = '';
      curBytes = 0;
      limit = 74; // continuation lines start with one space
    }
    cur += ch;
    curBytes += b;
  }
  parts.push(cur);
  return parts.join('\r\n ');
}

const compact = (iso: string) => iso.replace(/-/g, '');

export interface IcsOptions {
  calendarName: string;
  /** Adds REFRESH-INTERVAL hints for subscribed feeds. */
  feed?: boolean;
}

export function buildIcs(events: CalEvent[], { calendarName, feed = false }: IcsOptions): string {
  const stamp = `${compact(DATA_UPDATED)}T000000Z`;
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MYCal 2027 Malaysia//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(calendarName)}`,
    'X-WR-TIMEZONE:Asia/Kuala_Lumpur',
  ];
  if (feed) lines.push('REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:P1D');
  for (const ev of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.id}-${ev.start}@mycal2027`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(ev.start)}`,
      `DTEND;VALUE=DATE:${compact(addDays(ev.end, 1))}`,
      `SUMMARY:${escapeText(ev.title)}`,
      `DESCRIPTION:${escapeText(`${ev.note} (MYCal 2027)`)}`,
      `CATEGORIES:${escapeText(ev.cat)}`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

export function icsFileName(state: string): string {
  return `malaysia-2027-${state.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
}
