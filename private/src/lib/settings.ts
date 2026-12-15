import { DEFAULT_STATE, isValidState } from '../data/states.js';
import { DEFAULT_TOGGLES, ALL_CATEGORIES } from './events.js';
import { isIsoDate } from './dates.js';
import { PLAN_CATS } from './planner.js';
import type { CalEvent, Category, CategoryToggles, SyncTarget, TemplateId, ThemeMode } from '../types.js';

export interface Settings {
  state: string;
  template: TemplateId;
  owner: string;
  target: SyncTarget;
  toggles: CategoryToggles;
  disabled: string[];
  custom: CalEvent[];
  theme: ThemeMode;
  leaveBudget: number;
  /** categories the Smart Leave Planner treats as days off */
  planCats: Category[];
}

export const DEFAULT_SETTINGS: Settings = {
  state: DEFAULT_STATE,
  template: 'nordic',
  owner: 'My 2027 Schedule',
  target: 'google',
  toggles: DEFAULT_TOGGLES,
  disabled: [],
  custom: [],
  theme: 'system',
  leaveBudget: 8,
  planCats: ['public'],
};

const KEY = 'mycal2027p:v1';
const TEMPLATES: TemplateId[] = ['nordic', 'heritage', 'monochrome', 'botanical'];
const TARGETS: SyncTarget[] = ['google', 'outlook', 'office365'];
const THEMES: ThemeMode[] = ['system', 'light', 'dark'];

function sanitizeCustom(list: unknown): CalEvent[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((e): e is CalEvent => !!e && typeof e.id === 'string' && typeof e.title === 'string' && isIsoDate(e.start) && isIsoDate(e.end ?? e.start))
    .slice(0, 300)
    .map((e) => ({ id: e.id, title: e.title.slice(0, 120), start: e.start, end: e.end ?? e.start, cat: 'personal' as const, states: 'ALL' as const, note: typeof e.note === 'string' ? e.note.slice(0, 240) : 'Personal 2027 milestone.' }));
}

/** Validate unknown JSON into a safe Settings object. */
export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const toggles = { ...DEFAULT_TOGGLES };
  if (r.toggles && typeof r.toggles === 'object') {
    for (const c of ALL_CATEGORIES) {
      const v = (r.toggles as Record<string, unknown>)[c];
      if (typeof v === 'boolean') toggles[c] = v;
    }
  }
  const budget = Number(r.leaveBudget);
  return {
    state: typeof r.state === 'string' && isValidState(r.state) ? r.state : DEFAULT_SETTINGS.state,
    template: TEMPLATES.includes(r.template as TemplateId) ? (r.template as TemplateId) : DEFAULT_SETTINGS.template,
    owner: typeof r.owner === 'string' ? r.owner.slice(0, 80) : DEFAULT_SETTINGS.owner,
    target: TARGETS.includes(r.target as SyncTarget) ? (r.target as SyncTarget) : DEFAULT_SETTINGS.target,
    toggles,
    disabled: Array.isArray(r.disabled) ? r.disabled.filter((x): x is string => typeof x === 'string').slice(0, 500) : [],
    custom: sanitizeCustom(r.custom),
    theme: THEMES.includes(r.theme as ThemeMode) ? (r.theme as ThemeMode) : DEFAULT_SETTINGS.theme,
    planCats: Array.isArray(r.planCats) ? PLAN_CATS.filter((c) => (r.planCats as unknown[]).includes(c)) : DEFAULT_SETTINGS.planCats,
    leaveBudget: Number.isFinite(budget) ? Math.min(30, Math.max(1, Math.round(budget))) : DEFAULT_SETTINGS.leaveBudget,
  };
}

export function loadSettings(search: string = typeof location !== 'undefined' ? location.search : ''): Settings {
  let base = DEFAULT_SETTINGS;
  try {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null;
    if (stored) base = sanitize(JSON.parse(stored));
  } catch { /* corrupted storage → defaults */ }

  // A shared link wins over saved preferences.
  const p = new URLSearchParams(search);
  const fromUrl: Record<string, unknown> = { ...base };
  if (p.has('s')) fromUrl.state = p.get('s');
  if (p.has('t')) fromUrl.template = p.get('t');
  if (p.has('o')) fromUrl.owner = p.get('o');
  if (p.has('c')) {
    const on = new Set((p.get('c') ?? '').split(','));
    fromUrl.toggles = Object.fromEntries(ALL_CATEGORIES.map((c) => [c, on.has(c)]));
  }
  return sanitize(fromUrl);
}

export function saveSettings(s: Settings): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* quota / private mode */ }
}

export function shareQuery(s: Settings): string {
  const p = new URLSearchParams({ s: s.state, t: s.template, o: s.owner, c: ALL_CATEGORIES.filter((c) => s.toggles[c]).join(',') });
  return p.toString();
}
