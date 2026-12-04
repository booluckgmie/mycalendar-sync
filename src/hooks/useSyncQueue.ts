import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildSyncUrl } from '../lib/syncUrls';
import type { CalEvent, SyncTarget } from '../types';

export type SyncStatus = 'queued' | 'syncing' | 'synced';
export type SyncMode = 'guided' | 'auto';

/**
 * Opens a pre-filled calendar form. `noopener` in the features string would make window.open
 * always return null (so we couldn't detect blocked pop-ups) — null the opener by hand instead.
 */
export function openCalendar(ev: CalEvent, target: SyncTarget): boolean {
  const w = window.open(buildSyncUrl(ev, target), '_blank');
  if (!w) return false;
  try { w.opener = null; } catch { /* cross-origin already */ }
  return true;
}

export function useSyncQueue(target: SyncTarget, paceMs: number) {
  const [queue, setQueue] = useState<CalEvent[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [mode, setMode] = useState<SyncMode>('guided');
  const [status, setStatus] = useState<Record<string, SyncStatus>>({});
  const opened = useRef(-1);

  const done = queue.length > 0 && index >= queue.length;
  const syncedCount = useMemo(() => Object.values(status).filter((s) => s === 'synced').length, [status]);

  const start = useCallback((events: CalEvent[], m: SyncMode) => {
    opened.current = -1;
    setMode(m);
    setQueue(events);
    setIndex(0);
    setPaused(false);
    setBlocked(false);
    setStatus(Object.fromEntries(events.map((e) => [e.id, 'queued' as const])));
  }, []);

  const reset = useCallback(() => {
    opened.current = -1;
    setQueue([]);
    setIndex(0);
    setPaused(false);
    setBlocked(false);
    setStatus({});
  }, []);

  /** Guided mode: one click = one event, which browsers never treat as a blocked pop-up. */
  const openNext = useCallback(() => {
    const ev = queue[index];
    if (!ev) return;
    if (!openCalendar(ev, target)) { setBlocked(true); return; }
    setBlocked(false);
    setStatus((s) => ({ ...s, [ev.id]: 'synced' }));
    setIndex((i) => i + 1);
  }, [queue, index, target]);

  const syncOne = useCallback((ev: CalEvent) => {
    if (openCalendar(ev, target)) setStatus((s) => ({ ...s, [ev.id]: 'synced' }));
    else setBlocked(true);
  }, [target]);

  const togglePause = useCallback(() => { setPaused((p) => !p); setBlocked(false); }, []);

  // Auto mode: timer-driven. The `opened` ref guards against re-opening on re-render / StrictMode.
  useEffect(() => {
    if (mode !== 'auto' || paused || !queue.length || index >= queue.length) return;
    const ev = queue[index];
    if (opened.current !== index) {
      setStatus((s) => ({ ...s, [ev.id]: 'syncing' }));
      if (!openCalendar(ev, target)) { setPaused(true); setBlocked(true); return; }
      opened.current = index;
      setStatus((s) => ({ ...s, [ev.id]: 'synced' }));
    }
    const t = setTimeout(() => setIndex((i) => i + 1), paceMs);
    return () => clearTimeout(t);
  }, [mode, paused, queue, index, target, paceMs]);

  return { queue, index, paused, blocked, mode, status, done, syncedCount, start, reset, openNext, syncOne, togglePause };
}
