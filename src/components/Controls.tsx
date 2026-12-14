import { useEffect, useRef } from 'react';
import { STATES, groupOf, weekendLabel } from '../data/states';
import { ALL_CATEGORIES, CAT_META } from '../lib/events';
import { TARGET_LABEL } from '../lib/syncUrls';
import type { Category, SyncTarget, TemplateId } from '../types';
import type { Settings } from '../lib/settings';
import { useLang } from '../i18n';

export const TEMPLATES: { id: TemplateId; name: string; tag: string; sub: string; swatches: [string, string, string] }[] = [
  { id: 'nordic', name: 'Executive Nordic', tag: 'Clean Swiss', sub: 'Crisp slate & teal layout for desk/wall planning.', swatches: ['#0f766e', '#f0fdfa', '#0f172a'] },
  { id: 'heritage', name: 'Royal Heritage', tag: 'Editorial', sub: 'Warm ivory paper, serif headings, maroon/amber tones.', swatches: ['#7c2d12', '#b45309', '#fef3c7'] },
  { id: 'monochrome', name: 'Monochrome Architect', tag: 'Minimal Ink', sub: 'High-contrast monospace grid that saves colour ink.', swatches: ['#111827', '#6b7280', '#f3f4f6'] },
  { id: 'botanical', name: 'Vibrant Botanical', tag: 'Fresh Desk', sub: 'Emerald & citrus palette for family and study schedules.', swatches: ['#15803d', '#84cc16', '#dcfce7'] },
];

interface Props {
  settings: Settings;
  patch: (p: Partial<Settings>) => void;
  query: string;
  onQuery: (q: string) => void;
  active: number;
  total: number;
  petUnlocked: boolean;
  onPetUnlock: () => void;
  onPetLock: () => void;
}

export function Controls({ settings, patch, query, onQuery, active, total, petUnlocked, onPetUnlock, onPetLock }: Props) {
  const { t } = useLang();
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(el.tagName)) { e.preventDefault(); search.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const group = groupOf(settings.state);
  return (
    <section className="pref-panel">
      <div className="pref-top">
        <div>
          <h1 className="pref-heading">{t('Malaysia 2027 Calendar & Leave Planner')}</h1>
          <p className="pref-desc">{t('Pick your state, see exactly which holidays and school breaks apply, plan leave around long weekends, then sync, subscribe or print.')}</p>
        </div>
        <div className="badge-group" data-testid="group-badge">{t('KPM Group {group} ({state}) · {weekend} weekend', { group, state: settings.state, weekend: t(weekendLabel(settings.state)) })}</div>
      </div>

      <div className="controls-grid">
        <div className="field-box">
          <label className="field-label" htmlFor="owner">{t('Calendar owner / header title')}</label>
          <input id="owner" type="text" value={settings.owner} maxLength={80} onChange={(e) => patch({ owner: e.target.value })} />
        </div>
        <div className="field-box" data-tour="state">
          <label className="field-label" htmlFor="state">{t('State / Federal Territory')}</label>
          <select id="state" value={settings.state} onChange={(e) => patch({ state: e.target.value })}>
            {STATES.map((s) => <option key={s.name} value={s.name}>{s.label} ({t('Group {g}', { g: s.group })})</option>)}
          </select>
        </div>
        <div className="field-box">
          <label className="field-label" htmlFor="target">{t('Calendar sync target')}</label>
          <select id="target" value={settings.target} onChange={(e) => patch({ target: e.target.value as SyncTarget })}>
            {(Object.keys(TARGET_LABEL) as SyncTarget[]).map((k) => <option key={k} value={k}>{TARGET_LABEL[k].long}</option>)}
          </select>
        </div>
        <div className="field-box">
          <label className="field-label" htmlFor="search">{t('Filter events')} <kbd>/</kbd></label>
          <input id="search" ref={search} type="text" value={query} placeholder={t('Search Raya, Wesak, Penggal, Merdeka…')} onChange={(e) => onQuery(e.target.value)} />
        </div>
      </div>

      <div className="template-strip">
        <div className="field-label">{t('Template (interactive & print)')}</div>
        <div className="template-grid">
          {TEMPLATES.map((tpl) => (
            <button key={tpl.id} type="button" className={`tpl-card${settings.template === tpl.id ? ' selected' : ''}`} aria-pressed={settings.template === tpl.id} onClick={() => patch({ template: tpl.id })}>
              <div className="tpl-swatch-row">
                <div className="tpl-swatches">{tpl.swatches.map((c) => <span key={c} className="swatch" style={{ background: c }} />)}</div>
                <span className="tpl-tag">{t(tpl.tag)}</span>
              </div>
              <div className="tpl-name">{tpl.name}</div>
              <div className="tpl-sub">{t(tpl.sub)}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="cat-bar">
        <div className="cat-pills">
          {ALL_CATEGORIES.map((c: Category) => c === 'petronas' && !petUnlocked ? (
            <button key={c} type="button" className="cat-pill locked" onClick={onPetUnlock} title={t('Password needed — PET staff only')}>
              🔒 {t(CAT_META[c].label)}
            </button>
          ) : (
            <label key={c} className="cat-pill">
              <input type="checkbox" checked={settings.toggles[c]} onChange={(e) => patch({ toggles: { ...settings.toggles, [c]: e.target.checked } })} />
              {t(CAT_META[c].label)}
              {c === 'petronas' && <button type="button" className="cat-lock" onClick={onPetLock} title={t('Lock PETRONAS leave again')} aria-label={t('Lock PETRONAS leave again')}>🔓</button>}
            </label>
          ))}
        </div>
        <div className="kpi-strip" data-testid="kpi">
          <span>{t('Active:')} <strong>{active}</strong> / {total}</span>
          <span>{t('Template:')} <strong>{settings.template.toUpperCase()}</strong></span>
        </div>
      </div>
    </section>
  );
}
