import { isValidState } from '../data/states.js';
import { ALL_CATEGORIES, appliesTo, getAllEvents } from './events.js';
import { buildIcs } from './ics.js';
import { PLAN_CATS } from './planner.js';
import { isLang, type Lang } from '../i18n/lang.js';
import type { CalEvent, Category } from '../types.js';

const DEFAULT_FEED_CATS: Category[] = ['public', 'school', 'kpm-extra', 'leave'];
const DEFAULT_PLAN: Category[] = ['public'];

export interface FeedParams {
  state: string;
  cats: Category[];
  /** categories the Leave Combo tips treat as days off (never 'personal': it stays in the browser) */
  plan: Category[];
  /** language of titles and notes */
  lang?: Lang;
  /** PETRONAS access token; without a valid one the feed never contains PETRONAS leave */
  pk?: string;
  /** event ids the user switched off */
  exclude: string[];
}

export function parseFeedParams(search: URLSearchParams): FeedParams {
  const state = search.get('state') ?? 'Putrajaya';
  const catsRaw = search.get('cats');
  const cats = catsRaw
    ? catsRaw.split(',').filter((c): c is Category => (ALL_CATEGORIES as string[]).includes(c) && c !== 'personal')
    : DEFAULT_FEED_CATS;
  const planRaw = search.get('pc');
  const plan = planRaw === null ? DEFAULT_PLAN : PLAN_CATS.filter((c) => c !== 'personal' && planRaw.split(',').includes(c));
  const exclude = (search.get('x') ?? '').split(',').filter(Boolean).slice(0, 200);
  const hl = search.get('hl');
  const pk = search.get('pk') ?? undefined;
  return { state, cats, plan, lang: isLang(hl) ? hl : 'en', pk, exclude };
}

export function buildFeedUrlQuery({ state, cats, plan, lang = 'en', pk, exclude }: FeedParams): string {
  // PETRONAS leave only goes into a link that carries a token for it
  const kept = cats.filter((c) => c !== 'personal' && (c !== 'petronas' || !!pk));
  const p = new URLSearchParams({ state, cats: kept.join(',') });
  if (pk && kept.includes('petronas')) p.set('pk', pk);
  const pc = PLAN_CATS.filter((c) => c !== 'personal' && plan.includes(c));
  if (pc.join(',') !== DEFAULT_PLAN.join(',')) p.set('pc', pc.join(','));
  if (lang === 'ms') p.set('hl', 'ms');
  if (exclude.length) p.set('x', exclude.join(','));
  return p.toString();
}

/** Returns an ICS document, or null if the state is unknown. `pet` is passed only after the caller verified the token. */
export function buildFeed(params: FeedParams, pet: CalEvent[] = []): string | null {
  if (!isValidState(params.state)) return null;
  const exclude = new Set(params.exclude);
  const events = getAllEvents(params.state, [], params.plan, params.lang, pet)
    .filter((e) => params.cats.includes(e.cat) && appliesTo(e, params.state) && !exclude.has(e.id))
    .sort((a, b) => a.start.localeCompare(b.start));
  return buildIcs(events, { calendarName: `MYCal 2027 Private · ${params.state}`, feed: true });
}
