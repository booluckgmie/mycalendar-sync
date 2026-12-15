import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { STATES } from '../data/states';
import { useLang } from '../i18n';
import type { ViewMode } from '../types';

export const TOUR_KEY = 'mycal2027p:tour-done';

export function hasSeenTour(): boolean {
  try { return localStorage.getItem(TOUR_KEY) === '1'; } catch { return true; }
}
function markSeen() {
  try { localStorage.setItem(TOUR_KEY, '1'); } catch { /* private mode */ }
}

interface Step {
  target?: string;
  icon: string;
  title: string;
  body: string;
  view?: ViewMode;
}

export const STEPS: Step[] = [
  { icon: '👋', title: 'Welcome to MYCal 2027!', body: 'Everything you need for Malaysia’s 2027 holidays and school breaks — in one place. This 30-second tour shows you around. First, where do you live?' },
  { target: 'state', icon: '📍', title: 'Your state sets everything', body: 'Holidays differ by state. Change it any time here and the whole page updates — dates, school breaks and even which days count as weekend.', view: 'interactive' },
  { target: 'hero', icon: '⏳', title: 'What’s coming up', body: 'A live countdown to the next holiday, plus quick facts: how many holidays you get, and how many long weekends need no leave at all.' },
  { target: 'grid', icon: '🗓️', title: 'The year at a glance', body: 'Coloured days are holidays or school breaks — yellow is a public holiday, blue is school break. Tap any coloured day to see what it is.' },
  { target: 'events', icon: '✅', title: 'Your list, your choice', body: 'Tick or untick events to keep only what matters to you. You can also add your own dates — a trip, an exam, an anniversary.' },
  { target: 'subscribe', icon: '📲', title: 'Put it on your phone', body: 'Press “Add to Google Calendar” and the holidays appear in your calendar and stay up to date. On iPhone or Outlook, use the webcal button next to it.' },
  { target: 'tabs', icon: '🌴', title: 'Plan smart leave', body: 'Open “Leave Planner”, say how many leave days you have, and it finds the best days to take off — turning a few leave days into long breaks.' },
  { target: 'theme', icon: '🌗', title: 'Light or dark — your choice', body: 'Use this switch any time. “Auto” follows your phone or computer. Next to it, EN | BM switches the whole app between English and Bahasa Malaysia. You can also print a yearly planner from the Print button.' },
  { icon: '🎉', title: 'You’re all set!', body: 'That’s it. Tap “Quick tour” at the top whenever you want to see this again. Enjoy planning 2027!' },
];

interface Props {
  open: boolean;
  state: string;
  onState: (s: string) => void;
  onView: (v: ViewMode) => void;
  onClose: (finished: boolean) => void;
}

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Tour({ open, state, onState, onView, onClose }: Props) {
  const { t } = useLang();
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const primary = useRef<HTMLButtonElement>(null);
  const step = STEPS[i];
  const shown = { title: t(step.title), body: t(step.body) };
  const last = i === STEPS.length - 1;

  useEffect(() => { if (open) { setI(0); setCelebrate(false); } }, [open]);

  // Move to the step's target: switch view if needed, scroll to it, then keep measuring.
  useLayoutEffect(() => {
    if (!open) return;
    if (step.view) onView(step.view);
    if (!step.target) { setRect(null); return; }
    let raf = 0;
    const find = () => document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
    const measure = () => { const el = find(); setRect(el ? el.getBoundingClientRect() : null); };
    const el = find();
    if (el) {
      const tall = el.getBoundingClientRect().height > window.innerHeight * 0.6;
      el.scrollIntoView({ block: tall ? 'start' : 'center', behavior: reduced() ? 'auto' : 'smooth' });
    }
    const tick = () => { measure(); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    const stop = setTimeout(() => { cancelAnimationFrame(raf); measure(); }, 900);
    const onMove = () => measure();
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, { passive: true });
    return () => { cancelAnimationFrame(raf); clearTimeout(stop); window.removeEventListener('resize', onMove); window.removeEventListener('scroll', onMove); };
  }, [open, i, step.target, step.view, onView]);

  useEffect(() => { if (open) primary.current?.focus(); }, [open, i]);

  const finish = useCallback((done: boolean) => {
    markSeen();
    if (done) { setCelebrate(true); setTimeout(() => setCelebrate(false), 3200); }
    onClose(done);
  }, [onClose]);

  const next = useCallback(() => (last ? finish(true) : setI((n) => n + 1)), [last, finish]);
  const back = useCallback(() => setI((n) => Math.max(0, n - 1)), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish(false);
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, next, back, finish]);

  const placement = useMemo(() => {
    if (!rect || window.innerWidth < 720) return { mode: 'dock' as const };
    const h = 250;
    if (rect.bottom + h + 20 < window.innerHeight) return { mode: 'float' as const, top: rect.bottom + 14, left: Math.min(Math.max(12, rect.left), window.innerWidth - 392) };
    if (rect.top - h - 20 > 0) return { mode: 'float' as const, top: rect.top - h - 14, left: Math.min(Math.max(12, rect.left), window.innerWidth - 392) };
    return { mode: 'dock' as const };
  }, [rect]);

  return (
    <>
      {celebrate && <Confetti />}
      {open && (
        <div className="tour-root">
          <div className="tour-shield" onClick={() => undefined} />
          {rect && <div className="tour-spot" style={{ top: rect.top - 8, left: rect.left - 8, width: rect.width + 16, height: rect.height + 16 }} />}
          {!rect && <div className="tour-dim" />}
          <div
            className={`tour-card${placement.mode === 'dock' ? ' dock' : ''}${rect ? '' : ' center'}`}
            style={placement.mode === 'float' && rect ? { top: placement.top, left: placement.left } : undefined}
            role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body"
          >
            <div className="tour-icon" aria-hidden>{step.icon}</div>
            <div className="tour-step">{t('Step {i} of {n}', { i: i + 1, n: STEPS.length })}</div>
            <h2 id="tour-title">{shown.title}</h2>
            <p id="tour-body">{shown.body}</p>
            {i === 0 && (
              <label className="tour-pick">
                <span className="field-label">{t('My state')}</span>
                <select value={state} onChange={(e) => onState(e.target.value)} aria-label={t('Choose your state')}>
                  {STATES.map((s) => <option key={s.name} value={s.name}>{s.label}</option>)}
                </select>
              </label>
            )}
            <div className="tour-dots" aria-hidden>{STEPS.map((_, n) => <span key={n} className={n === i ? 'on' : n < i ? 'done' : ''} />)}</div>
            <div className="tour-actions">
              {!last && <button type="button" className="link-btn muted" onClick={() => finish(false)}>{t('Skip tour')}</button>}
              <span style={{ flex: 1 }} />
              {i > 0 && <button type="button" className="btn" onClick={back}>{t('Back')}</button>}
              <button type="button" ref={primary} className="btn btn-primary" onClick={next}>{last ? t('Start exploring 🚀') : i === 0 ? t('Show me around →') : t('Next →')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const COLORS = ['#f59e0b', '#14b8a6', '#ec4899', '#6366f1', '#22c55e', '#ef4444'];
function Confetti() {
  const pieces = useMemo(() => Array.from({ length: 36 }, (_, n) => ({ n, left: (n * 100) / 36 + Math.random() * 2, delay: Math.random() * 0.5, dur: 1.8 + Math.random() * 1.4, color: COLORS[n % COLORS.length], rot: Math.random() * 360 })), []);
  return (
    <div className="confetti" aria-hidden>
      {pieces.map((p) => <i key={p.n} style={{ left: `${p.left}%`, background: p.color, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, transform: `rotate(${p.rot}deg)` }} />)}
    </div>
  );
}
