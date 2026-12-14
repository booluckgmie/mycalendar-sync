import { useMemo, useState } from 'react';
import { MONTHS, YEAR, daysInMonth, formatDate, isoOf } from '../lib/dates';
import { CAT_META } from '../lib/events';
import { MAX_TRIP_LENGTH, PLAN_CATS, findBridges, makeOffDay, planLeave, type Bridge } from '../lib/planner';
import { ideasFor } from '../lib/trips';
import { buildSyncUrl, TARGET_LABEL } from '../lib/syncUrls';
import type { CalEvent, Category, SyncTarget } from '../types';

interface Props {
  state: string;
  budget: number;
  onBudget: (n: number) => void;
  planCats: Category[];
  onPlanCats: (c: Category[]) => void;
  custom: CalEvent[];
  target: SyncTarget;
  existingIds: Set<string>;
  onAddPersonal: (events: CalEvent[]) => void;
  onToast: (m: string) => void;
}

const range = (b: Bridge) => `${formatDate(b.start)} → ${formatDate(b.end)}`;

function toEvent(b: Bridge, title: string): CalEvent {
  return { id: `plan-${b.start}-${b.end}`, title, start: b.start, end: b.end, cat: 'personal', states: 'ALL', note: `Leave on ${b.leaveDates.join(', ')}.` };
}

export function LeavePlanner({ state, budget, onBudget, planCats, onPlanCats, custom, target, existingIds, onAddPersonal, onToast }: Props) {
  const opts = useMemo(() => ({ cats: planCats, custom }), [planCats, custom]);
  const plan = useMemo(() => planLeave(state, budget, opts), [state, budget, opts]);
  const isOff = useMemo(() => makeOffDay(state, opts), [state, opts]);
  const leaveSet = useMemo(() => new Set(plan.leaveDates), [plan]);
  const pool = useMemo(() => {
    const all = findBridges(state, 3, opts);
    const trips = all.filter((b) => b.length <= MAX_TRIP_LENGTH);
    return trips.length ? trips : all;
  }, [state, opts]);
  const [roll, setRoll] = useState<{ b: Bridge; seed: number } | null>(null);

  const surprise = () => {
    if (!pool.length) return;
    const seed = Math.floor(Math.random() * 1000);
    setRoll({ b: pool[seed % pool.length], seed });
  };
  const idea = roll ? ideasFor(roll.b, roll.seed) : null;
  const roi = plan.leaveUsed ? plan.totalDaysOff / plan.leaveUsed : 0;

  const addPlan = () => {
    const fresh = plan.breaks.filter((b) => !existingIds.has(`plan-${b.start}-${b.end}`));
    if (!fresh.length) return onToast('Plan already on your calendar.');
    onAddPersonal(fresh.map((b) => toEvent(b, `🌴 ${b.length}-day break (leave ${b.cost}d)`)));
    onToast(`Added ${fresh.length} breaks as personal dates`);
  };

  return (
    <div className="planner">
      <div className="card planner-card">
        <div className="card-header">
          <div>
            <div className="card-title">Smart Leave Planner · {state}</div>
            <div className="card-sub">Finds the best bridge days between weekends and the days off you choose below, for your leave budget.</div>
          </div>
          <button type="button" className="btn btn-gold" onClick={surprise}>🎲 Surprise me</button>
        </div>

        <div className="feed-body">
          <div className="budget-row">
            <label htmlFor="budget" className="field-label">Annual leave to spend: <strong>{budget} day{budget > 1 ? 's' : ''}</strong></label>
            <input id="budget" type="range" min={1} max={20} value={budget} onChange={(e) => onBudget(Number(e.target.value))} />
          </div>

          <div className="plan-counts" data-testid="plan-counts">
            <span className="field-label">Count as days off:</span>
            <div className="cat-pills">
              {PLAN_CATS.map((c) => (
                <label key={c} className="cat-pill">
                  <input type="checkbox" checked={planCats.includes(c)} onChange={(e) => onPlanCats(e.target.checked ? [...planCats, c] : planCats.filter((x) => x !== c))} />
                  {CAT_META[c].label}
                </label>
              ))}
            </div>
            <p className="card-sub">Weekends always count. Tick KPM school break or Cuti Tambahan KPM if you’re a parent or teacher, PETRONAS if you’re PET staff, and Personal Date to include your own dates (trips added by the planner are ignored). Leave Combo is the planner’s own result, so it isn’t an input.</p>
          </div>

          <div className="plan-summary" data-testid="plan-summary">
            <div><strong>{plan.totalDaysOff}</strong><span>days off in {plan.breaks.length} breaks</span></div>
            <div><strong>{plan.leaveUsed}</strong><span>leave days used</span></div>
            <div><strong>{roi ? `${roi.toFixed(1)}×` : '—'}</strong><span>return on leave</span></div>
          </div>

          {roll && idea && (
            <div className="surprise" data-testid="surprise">
              <div className="eyebrow">🎲 Your surprise getaway</div>
              <div className="cd-title">{idea.title}</div>
              <p className="card-sub">{idea.why}</p>
              <p><strong>{roll.b.length} days</strong> · {range(roll.b)} · only <strong>{roll.b.cost}</strong> leave day{roll.b.cost > 1 ? 's' : ''} ({roll.b.leaveDates.map((d) => formatDate(d)).join(', ')})</p>
              <div className="sync-controls">
                <button type="button" className="btn btn-primary" onClick={() => { onAddPersonal([toEvent(roll.b, `✈️ ${idea.title}`)]); onToast('Trip added to your dates'); }}>Add to my dates</button>
                <a className="btn" target="_blank" rel="noopener noreferrer" href={buildSyncUrl(toEvent(roll.b, `✈️ ${idea.title}`), target)}>Open in {TARGET_LABEL[target].short}</a>
                <button type="button" className="btn" onClick={surprise}>Roll again</button>
              </div>
            </div>
          )}

          <div className="ribbon" aria-label="Year at a glance">
            {MONTHS.map((m, mi) => (
              <div key={m} className="ribbon-row">
                <span className="ribbon-label">{m.slice(0, 3)}</span>
                <div className="ribbon-cells">
                  {Array.from({ length: daysInMonth(YEAR, mi) }, (_, i) => {
                    const iso = isoOf(YEAR, mi, i + 1);
                    const cls = leaveSet.has(iso) ? 'leave' : isOff(iso) ? 'off' : 'work';
                    return <span key={iso} className={`ribbon-cell ${cls}`} title={`${iso}${cls === 'leave' ? ' · take leave' : cls === 'off' ? ' · day off' : ''}`} />;
                  })}
                </div>
              </div>
            ))}
            <div className="legend">
              <span><i className="ribbon-cell work" /> workday</span>
              <span><i className="ribbon-cell off" /> weekend / day off</span>
              <span><i className="ribbon-cell leave" /> take leave</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Your optimal breaks</div>
            <div className="card-sub">In date order · weekends follow your state (Fri–Sat in Kedah, Kelantan &amp; Terengganu).</div>
          </div>
          <button type="button" className="btn btn-primary" onClick={addPlan} disabled={!plan.breaks.length}>Add all to my dates</button>
        </div>
        <div className="feed-body">
          <div className="event-list" style={{ maxHeight: 'none' }}>
            {plan.breaks.length === 0 && <p className="card-sub">No bridge opportunities fit this budget.</p>}
            {plan.breaks.map((b) => (
              <div key={b.start} className="ev-item" data-testid="break">
                <div>
                  <div className="ev-date">{range(b)}</div>
                  <div className="ev-title">{b.length} days off for {b.cost} leave day{b.cost > 1 ? 's' : ''}</div>
                  <div className="ev-meta">
                    <span className="pill pill-leave">Take: {b.leaveDates.map((d) => formatDate(d, { weekday: 'short', day: 'numeric', month: 'short' })).join(' & ')}</span>
                    <span className="card-sub">{b.holidays.length ? b.holidays.join(' + ') : 'Weekends'}</span>
                  </div>
                </div>
                <div className="ev-actions">
                  <button type="button" className="mini-btn" onClick={() => { onAddPersonal([toEvent(b, `🌴 ${b.length}-day break (leave ${b.cost}d)`)]); onToast('Break added to your dates'); }} disabled={existingIds.has(`plan-${b.start}-${b.end}`)}>
                    {existingIds.has(`plan-${b.start}-${b.end}`) ? 'Added' : '+ Add'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
