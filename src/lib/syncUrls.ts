import type { CalEvent, SyncTarget } from '../types.js';
import { addDays } from './dates.js';

export const TARGET_LABEL: Record<SyncTarget, { long: string; short: string }> = {
  google: { long: 'Google Calendar', short: 'Google' },
  outlook: { long: 'Outlook.com', short: 'Outlook' },
  office365: { long: 'Microsoft 365', short: 'M365' },
};

/** Deep-link that opens a pre-filled "new all-day event" form in the chosen calendar. */
export function buildSyncUrl(ev: CalEvent, target: SyncTarget): string {
  const endExclusive = addDays(ev.end, 1);
  const body = `${ev.note} (MYCal 2027)`;
  if (target === 'outlook' || target === 'office365') {
    const p = new URLSearchParams({ path: '/calendar/action/compose', rru: 'addevent', subject: ev.title, startdt: ev.start, enddt: endExclusive, body, allday: 'true' });
    const host = target === 'outlook' ? 'outlook.live.com' : 'outlook.office.com';
    return `https://${host}/calendar/0/deeplink/compose?${p.toString()}`;
  }
  const p = new URLSearchParams({ action: 'TEMPLATE', text: ev.title, dates: `${ev.start.replace(/-/g, '')}/${endExclusive.replace(/-/g, '')}`, details: body });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
