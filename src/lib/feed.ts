import { isValidState } from '../data/states.js';
import { ALL_CATEGORIES, appliesTo, getAllEvents } from './events.js';
import { buildIcs } from './ics.js';
import type { Category } from '../types.js';

const DEFAULT_FEED_CATS: Category[] = ['public', 'school', 'kpm-extra', 'leave'];

export interface FeedParams {
  state: string;
  cats: Category[];
  /** event ids the user switched off */
  exclude: string[];
}

export function parseFeedParams(search: URLSearchParams): FeedParams {
  const state = search.get('state') ?? 'Putrajaya';
  const catsRaw = search.get('cats');
  const cats = catsRaw
    ? catsRaw.split(',').filter((c): c is Category => (ALL_CATEGORIES as string[]).includes(c) && c !== 'personal')
    : DEFAULT_FEED_CATS;
  const exclude = (search.get('x') ?? '').split(',').filter(Boolean).slice(0, 200);
  return { state, cats, exclude };
}

export function buildFeedUrlQuery({ state, cats, exclude }: FeedParams): string {
  const p = new URLSearchParams({ state, cats: cats.filter((c) => c !== 'personal').join(',') });
  if (exclude.length) p.set('x', exclude.join(','));
  return p.toString();
}

/** Returns an ICS document, or null if the state is unknown. */
export function buildFeed(params: FeedParams): string | null {
  if (!isValidState(params.state)) return null;
  const exclude = new Set(params.exclude);
  const events = getAllEvents(params.state)
    .filter((e) => params.cats.includes(e.cat) && appliesTo(e, params.state) && !exclude.has(e.id))
    .sort((a, b) => a.start.localeCompare(b.start));
  return buildIcs(events, { calendarName: `MYCal 2027 · ${params.state}`, feed: true });
}
