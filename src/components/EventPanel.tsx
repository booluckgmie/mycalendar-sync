import { useState } from 'react';
import { YEAR, formatRange, isIsoDate } from '../lib/dates';
import { CAT_META } from '../lib/events';
import { emojiFor } from '../lib/emoji';
import { useLang } from '../i18n';
import { TARGET_LABEL } from '../lib/syncUrls';
import type { useSyncQueue } from '../hooks/useSyncQueue';
import type { CalEvent, SyncTarget } from '../types';

interface Props {
  events: CalEvent[];
  disabled: Set<string>;
  target: SyncTarget;
  queue: ReturnType<typeof useSyncQueue>;
  focusedDate: string | null;
  onClearFocus: () => void;
  onToggle: (id: string) => void;
  onToggleAll: (enable: boolean) => void;
  onAdd: (ev: CalEvent) => void;
  onRemove: (id: string) => void;
  onToast: (m: string) => void;
}

export function EventPanel({ events, disabled, target, queue, focusedDate, onClearFocus, onToggle, onToggleAll, onAdd, onRemove, onToast }: Props) {
  const { t } = useLang();
  const [title, setTitle] = useState('');
  const [start, setStart] = useState(`${YEAR}-06-15`);
  const [end, setEnd] = useState('');
  const short = TARGET_LABEL[target].short;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const last = end || start;
    if (!title.trim() || !isIsoDate(start) || !isIsoDate(last)) return onToast(t('Enter a title and a valid date.'));
    if (!start.startsWith(`${YEAR}-`) || !last.startsWith(`${YEAR}-`)) return onToast(t('Dates must be in {year}.', { year: YEAR }));
    if (last < start) return onToast(t('End date is before the start date.'));
    onAdd({ id: `custom-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, title: title.trim().slice(0, 120), start, end: last, cat: 'personal', states: 'ALL', note: t('Personal 2027 milestone.') });
    setTitle('');
    setEnd('');
    onToast(t('Added “{title}”', { title: title.trim() }));
  };

  return (
    <div className="card" data-tour="events">
      <div className="card-header">
        <div>
          <div className="card-title">{t('Dates & Sync Queue')}</div>
          <div className="card-sub">{focusedDate ? <>{t('Showing {date}', { date: focusedDate })} · <button type="button" className="link-btn" onClick={onClearFocus}>{t('show all')}</button></> : t('Add personal dates, toggle items, or sync one by one.')}</div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="mini-btn" onClick={() => onToggleAll(true)}>{t('Select all')}</button>
          <button type="button" className="mini-btn" onClick={() => onToggleAll(false)}>{t('Select none')}</button>
        </div>
      </div>
      <div className="feed-body">
        <form className="add-custom-box" onSubmit={add}>
          <div className="field-label">{t('Add personal date / milestone')}</div>
          <div className="add-custom-row">
            <input type="text" aria-label={t('Title')} value={title} maxLength={120} placeholder={t('e.g., Family trip, Exam, Anniversary…')} onChange={(e) => setTitle(e.target.value)} />
            <input type="date" aria-label={t('Start date')} value={start} min={`${YEAR}-01-01`} max={`${YEAR}-12-31`} onChange={(e) => setStart(e.target.value)} />
            <input type="date" aria-label={t('End date (optional)')} value={end} min={start} max={`${YEAR}-12-31`} onChange={(e) => setEnd(e.target.value)} />
            <button type="submit" className="btn btn-primary">{t('+ Add')}</button>
          </div>
        </form>

        <div className="event-list" data-testid="event-list">
          {events.length === 0 && <p className="card-sub">{t('No events match your current filters.')}</p>}
          {events.map((ev) => {
            const on = !disabled.has(ev.id);
            const st = queue.status[ev.id];
            const label = st === 'synced' ? t('Synced to {name}', { name: short }) : st === 'syncing' ? t('Syncing…') : st === 'queued' ? t('Queued') : t('Ready');
            return (
              <div key={ev.id} className={`ev-item${on ? '' : ' disabled'}${st === 'syncing' || st === 'synced' ? ` ${st}` : ''}`}>
                <div className="ev-left">
                  <input type="checkbox" className="ev-check" checked={on} onChange={() => onToggle(ev.id)} aria-label={t('Include {title}', { title: ev.title })} />
                  <div>
                    <div className="ev-date">{formatRange(ev.start, ev.end)}</div>
                    <div className="ev-title"><span aria-hidden className="ev-emoji">{emojiFor(ev.title)}</span> {ev.title}</div>
                    <div className="ev-meta">
                      <span className={`pill pill-${ev.cat}`}>{t(CAT_META[ev.cat].label)}</span>
                      <span className={`sync-badge ${st ?? ''}`}>{label}</span>
                      <span className="card-sub">{ev.note}</span>
                    </div>
                  </div>
                </div>
                <div className="ev-actions">
                  <button type="button" className="mini-btn" onClick={() => queue.syncOne(ev)}>+ {short}</button>
                  {ev.cat === 'personal' && <button type="button" className="mini-btn danger" aria-label={t('Delete {title}', { title: ev.title })} onClick={() => onRemove(ev.id)}>✕</button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
