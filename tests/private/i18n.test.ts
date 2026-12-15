import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MS } from '../../private/src/i18n/ms';
import { fill, translate } from '../../private/src/i18n/lang';
import { BASE_EVENTS } from '../../private/src/data/events';
import { STATES, weekendLabel } from '../../private/src/data/states';
import { CAT_META, filterEvents, DEFAULT_TOGGLES, holidaysFor } from '../../private/src/lib/events';
import { ALL_IDEAS } from '../../private/src/lib/trips';
import { TEMPLATES } from '../../private/src/components/Controls';
import { STEPS } from '../../private/src/components/Tour';
import { OPTIONS as THEME_OPTIONS } from '../../private/src/components/ThemeToggle';
import { buildFeed, buildFeedUrlQuery, parseFeedParams } from '../../private/src/lib/feed';
import { leaveTipEvents } from '../../private/src/lib/planner';
import { emojiFor } from '../../private/src/lib/emoji';
import { detectLang } from '../../private/src/i18n';

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((f: string) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? sources(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
}

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('BM translations', () => {
  it('covers every literal t(…) / tr(…) string in the source', () => {
    const re = /\b(?:t|tr)\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`$]*)`)/g;
    const missing: string[] = [];
    for (const file of sources('private/src').filter((f) => !f.includes('i18n/ms'))) {
      for (const m of readFileSync(file, 'utf8').matchAll(re)) {
        const key = (m[1] ?? m[2] ?? m[3]).replace(/\\'/g, "'");
        if (!(key in MS)) missing.push(`${file}: ${key}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('covers all data-driven text', () => {
    const need = new Set<string>();
    for (const e of BASE_EVENTS) { need.add(e.title); need.add(e.note); }
    for (const c of Object.values(CAT_META)) need.add(c.label);
    for (const s of STATES) need.add(weekendLabel(s.name));
    for (const t of TEMPLATES) { need.add(t.tag); need.add(t.sub); }
    for (const s of STEPS) { need.add(s.title); need.add(s.body); }
    for (const o of THEME_OPTIONS) { need.add(o.label); need.add(o.hint); }
    for (const i of ALL_IDEAS()) { need.add(i.title); need.add(i.why); }
    for (const d of ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']) need.add(d);
    expect([...need].filter((k) => !(k in MS))).toEqual([]);
  });

  it('keeps {placeholders} identical between English and BM', () => {
    const bad = Object.entries(MS).filter(([en, ms]) => placeholders(en).join() !== placeholders(ms).join());
    expect(bad).toEqual([]);
  });

  it('falls back to English for unknown text and fills params', () => {
    expect(translate('ms', MS, 'No such key {x}', { x: 1 })).toBe('No such key 1');
    expect(translate('en', MS, 'Quick tour')).toBe('Quick tour');
    expect(translate('ms', MS, 'Quick tour')).toBe('Lawatan ringkas');
    expect(fill('{a}-{b}', { a: 1 })).toBe('1-{b}');
  });

  it('translates event titles, notes and generated tips', () => {
    const ms = filterEvents({ state: 'Selangor', toggles: DEFAULT_TOGGLES, lang: 'ms' });
    expect(ms.find((e) => e.id === 'ph-merdeka')?.title).toBe('Hari Kebangsaan (Hari Merdeka)');
    expect(ms.find((e) => e.id === 'sch-mid-b')?.note).toContain('Mei');
    const tip = leaveTipEvents('Selangor', { lang: 'ms' })[0];
    expect(tip.title).toMatch(/^Tip Cuti 1 Hari: Rehat \d+ Hari \(Ambil /);
    expect(leaveTipEvents('Selangor')[0].title).toMatch(/^1-Day Leave Tip/);
    expect(holidaysFor('Selangor', 'ms').some((h) => h.title === 'Hari Krismas')).toBe(true);
    // no English left in any translated base event
    const left = ms.filter((e) => e.cat !== 'personal' && e.cat !== 'leave' && e.title === BASE_EVENTS.find((b) => b.id === e.id)?.title && !/^(Thaipusam|Deepavali|Nuzul Al-Quran|Israk dan Mikraj|Awal Muharram|Hari Raya Haji)/.test(e.title));
    expect(left.map((e) => e.title)).toEqual([]);
  });

  it('keeps emoji working on BM titles', () => {
    expect(emojiFor('Tahun Baru Cina (Hari Pertama)')).toBe('🏮');
    expect(emojiFor('Hari Krismas')).toBe('🎄');
    expect(emojiFor('Hari Keputeraan Sultan Johor')).toBe('👑');
    expect(emojiFor('Hari Kebangsaan (Hari Merdeka)')).toBe('🇲🇾');
    expect(emojiFor('Tip Cuti 1 Hari: Rehat 4 Hari (Ambil Jum, 5 Mac)')).toBe('🌴');
  });

  it('feed follows the language (hl=ms), English by default', () => {
    expect(buildFeedUrlQuery({ state: 'Selangor', cats: ['public'], plan: ['public'], exclude: [] })).not.toContain('hl=');
    expect(buildFeedUrlQuery({ state: 'Selangor', cats: ['public'], plan: ['public'], lang: 'ms', exclude: [] })).toContain('hl=ms');
    const en = buildFeed(parseFeedParams(new URLSearchParams('state=Selangor&cats=public')))!;
    const ms = buildFeed(parseFeedParams(new URLSearchParams('state=Selangor&cats=public&hl=ms')))!;
    expect(en).toContain('Christmas Day');
    expect(ms).toContain('Hari Krismas');
    expect(ms).not.toContain('SUMMARY:Christmas Day');
    expect(parseFeedParams(new URLSearchParams('hl=zz')).lang).toBe('en');
  });

  it('picks the language: ?lang wins, then saved choice, then browser', () => {
    expect(detectLang('?lang=ms', 'en', 'en-US')).toBe('ms');
    expect(detectLang('', 'ms', 'en-US')).toBe('ms');
    expect(detectLang('', null, 'ms-MY')).toBe('ms');
    expect(detectLang('', null, 'en-MY')).toBe('en');
    expect(detectLang('?lang=xx', 'bogus', 'en-GB')).toBe('en');
  });
});
