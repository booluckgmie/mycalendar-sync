import { useState } from 'react';
import type { useSyncQueue } from '../hooks/useSyncQueue';
import { TARGET_LABEL } from '../lib/syncUrls';
import { useLang } from '../i18n';
import type { CalEvent, SyncTarget } from '../types';

type Queue = ReturnType<typeof useSyncQueue>;

interface Props {
  queue: Queue;
  active: CalEvent[];
  target: SyncTarget;
  paceMs: number;
  onPace: (ms: number) => void;
  onToast: (m: string) => void;
}

export function SyncBar({ queue, active, target, paceMs, onPace, onToast }: Props) {
  const { t } = useLang();
  const name = TARGET_LABEL[target].long;
  const total = queue.queue.length;
  const pct = total ? Math.round((queue.syncedCount / total) * 100) : 0;
  const [mode, setMode] = useState<'guided' | 'auto'>('guided');
  const running = total > 0 && !queue.done;

  let title = t('Batch sync ready');
  let sub = t('Target: {name} · {n} selected events.', { name, n: active.length });
  if (total && queue.done) { title = t('Completed ({done}/{total} sent to {name})', { done: queue.syncedCount, total, name }); sub = t('All queued events dispatched.'); }
  else if (total && queue.mode === 'guided') { title = t('Guided sync: {done}/{total} ({pct}%)', { done: queue.syncedCount, total, pct }); sub = t('Click “Open next”, then press SAVE in the {name} tab — nothing is added until you do. Event {i} of {total}.', { name, i: Math.min(queue.index + 1, total), total }); }
  else if (total) { title = queue.paused ? t('Paused ({done}/{total})', { done: queue.syncedCount, total }) : t('Auto-syncing to {name}: {done}/{total} ({pct}%)', { name, done: queue.syncedCount, total, pct }); sub = queue.blocked ? t('Pop-up blocked — allow pop-ups for this site, then press Resume.') : t('Each event opens in its own tab.'); }

  const begin = () => {
    if (!active.length) { onToast(t('No active events selected to sync.')); return; }
    queue.start(active, mode);
  };

  return (
    <section className="auto-sync-bar">
      <div className="auto-sync-top">
        <div>
          <div className="sync-status-text">{title}</div>
          <div className="sync-sub-text">{sub}</div>
          {queue.blocked && queue.mode === 'guided' && <div className="sync-sub-text warn">{t('Pop-up blocked — allow pop-ups for this site and click again.')}</div>}
        </div>
        <div className="sync-controls">
          {!running && (
            <>
              <label className="field-label" htmlFor="syncMode" style={{ margin: 0 }}>{t('Mode:')}</label>
              <select id="syncMode" className="inline-select" value={mode} onChange={(e) => setMode(e.target.value as 'guided' | 'auto')}>
                <option value="guided">{t('Guided (1 click per event — reliable)')}</option>
                <option value="auto">{t('Auto timer (may be blocked)')}</option>
              </select>
            </>
          )}
          {mode === 'auto' && !running && (
            <select className="inline-select" value={paceMs} onChange={(e) => onPace(Number(e.target.value))} aria-label={t('Pace')}>
              <option value={650}>{t('Fast (0.65s)')}</option>
              <option value={1200}>{t('Standard (1.2s)')}</option>
              <option value={2200}>{t('Safe (2.2s)')}</option>
            </select>
          )}
          {!running && <button type="button" className="btn btn-primary" onClick={begin}>{t('Start sync ({n})', { n: active.length })}</button>}
          {running && queue.mode === 'guided' && <button type="button" className="btn btn-primary" onClick={queue.openNext}>{t('Open next ({i}/{total})', { i: queue.index + 1, total })}</button>}
          {running && queue.mode === 'auto' && <button type="button" className="btn" onClick={queue.togglePause}>{queue.paused ? t('Resume') : t('Pause')}</button>}
          <button type="button" className="btn" onClick={queue.reset} disabled={!total}>{t('Reset status')}</button>
        </div>
      </div>
      <div className="progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </section>
  );
}
