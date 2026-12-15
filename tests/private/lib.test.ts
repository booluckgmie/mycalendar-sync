import { describe, expect, it } from 'vitest';
import { BASE_EVENTS } from '../../private/src/data/events';
import { petEvents } from '../../private/src/server/pet';
import { STATES, weekendDays } from '../../private/src/data/states';
import { addDays, daysBetween, dow, expandRange, isIsoDate, todayInMalaysia } from '../../private/src/lib/dates';
import { appliesTo as appliesToState, buildDateLookup, filterEvents, DEFAULT_TOGGLES } from '../../private/src/lib/events';
import { buildFeed, buildFeedUrlQuery, parseFeedParams } from '../../private/src/lib/feed';
import { buildSheetXlsx, sheetFileName } from '../../private/src/lib/exportSheet';
import { crc32, excelSerial } from '../../private/src/lib/xlsx';
import { buildIcs, escapeText, foldLine } from '../../private/src/lib/ics';
import { findBridges, leaveTipEvents, makeOffDay, naturalStats, planLeave } from '../../private/src/lib/planner';
import { DEFAULT_SETTINGS, loadSettings, sanitize } from '../../private/src/lib/settings';
import { buildSyncUrl } from '../../private/src/lib/syncUrls';

describe('dates', () => {
  it('adds days across month/year boundaries without timezone drift', () => {
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(addDays('2027-12-31', 1)).toBe('2028-01-01');
    expect(daysBetween('2027-01-01', '2027-12-31')).toBe(364);
    expect(dow('2027-01-01')).toBe(5); // Friday
  });
  it('expands inclusive ranges and validates ISO strings', () => {
    expect(expandRange('2027-03-05', '2027-03-07')).toEqual(['2027-03-05', '2027-03-06', '2027-03-07']);
    expect(isIsoDate('2027-02-30')).toBe(false);
    expect(isIsoDate('2027-06-15')).toBe(true);
  });
  it('computes the Malaysian calendar date at UTC+8', () => {
    expect(todayInMalaysia(new Date('2027-03-09T17:00:00Z'))).toBe('2027-03-10');
  });
});

describe('dataset integrity', () => {
  it('has unique ids and valid 2027 ranges', () => {
    const ids = new Set<string>();
    for (const e of BASE_EVENTS) {
      expect(ids.has(e.id), `duplicate id ${e.id}`).toBe(false);
      ids.add(e.id);
      expect(isIsoDate(e.start) && isIsoDate(e.end)).toBe(true);
      expect(e.start <= e.end).toBe(true);
      expect(e.start.startsWith('2027-')).toBe(true);
      if (e.states !== 'ALL') for (const s of e.states) expect(STATES.some((x) => x.name === s), `${e.id}: ${s}`).toBe(true);
    }
  });
  it('every state sees nationwide holidays', () => {
    for (const s of STATES) {
      const titles = filterEvents({ state: s.name, toggles: DEFAULT_TOGGLES }).map((e) => e.id);
      expect(titles).toContain('ph-merdeka');
    }
  });
  it('uses Fri–Sat weekends only for Group A', () => {
    expect(weekendDays('Kelantan')).toEqual([5, 6]);
    expect(weekendDays('Selangor')).toEqual([0, 6]);
  });
});

describe('ics', () => {
  it('escapes reserved characters instead of dropping them', () => {
    expect(escapeText('a,b;c\\d\ne')).toBe('a\\,b\;c\\\\d\\ne');
  });
  it('folds long lines at 75 octets and never splits multibyte characters', () => {
    const folded = foldLine('SUMMARY:' + 'é'.repeat(80));
    for (const part of folded.split('\r\n')) expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, '')).toBe('SUMMARY:' + 'é'.repeat(80));
  });
  it('builds a CRLF calendar with exclusive all-day end dates', () => {
    const ics = buildIcs([BASE_EVENTS[0]], { calendarName: 'Test' });
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART;VALUE=DATE:20270101');
    expect(ics).toContain('DTEND;VALUE=DATE:20270102');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });
});

describe('leave planner', () => {
  it('finds the classic Merdeka bridge for Group B (take Mon 30 Aug)', () => {
    const bridges = findBridges('Selangor', 1);
    const b = bridges.find((x) => x.leaveDates[0] === '2027-08-30');
    expect(b).toBeDefined();
    expect(b!.length).toBeGreaterThanOrEqual(4);
  });
  it('adapts to Fri–Sat weekends (Group A never suggests a Friday leave)', () => {
    for (const e of leaveTipEvents('Kelantan')) expect(dow(e.start)).not.toBe(5);
  });
  it('treats weekends and applicable holidays as days off', () => {
    const off = makeOffDay('Selangor');
    expect(off('2027-01-02')).toBe(true); // Saturday
    expect(off('2027-01-22')).toBe(true); // Thaipusam
    expect(off('2027-01-05')).toBe(false);
    expect(makeOffDay('Kedah')('2027-01-22')).toBe(true); // Friday = weekend in Group A
    expect(makeOffDay('Putrajaya')('2027-02-01')).toBe(true); // Federal Territory Day
    expect(makeOffDay('Selangor')('2027-02-01')).toBe(false); // not observed in Selangor
  });
  it('never exceeds the leave budget and never overlaps breaks', () => {
    for (const budget of [1, 3, 8, 14, 30]) {
      const plan = planLeave('Putrajaya', budget);
      expect(plan.leaveUsed).toBeLessThanOrEqual(budget);
      for (let i = 1; i < plan.breaks.length; i++) expect(plan.breaks[i].start > plan.breaks[i - 1].end).toBe(true);
      expect(plan.totalDaysOff).toBe(plan.breaks.reduce((s, b) => s + b.length, 0));
    }
  });
  it('more budget never yields fewer days off', () => {
    const a = planLeave('Johor', 4).totalDaysOff;
    const b = planLeave('Johor', 10).totalDaysOff;
    expect(b).toBeGreaterThanOrEqual(a);
  });
  it('reports natural stats', () => {
    const s = naturalStats('Selangor');
    expect(s.longestStreak).toBeGreaterThanOrEqual(3);
    expect(s.longWeekends).toBeGreaterThan(0);
  });
});

describe('filtering & lookup', () => {
  it('filters by state, category and query', () => {
    const kedah = filterEvents({ state: 'Kedah', toggles: { ...DEFAULT_TOGGLES, school: false, 'kpm-extra': false, leave: false } });
    expect(kedah.some((e) => e.id === 'ph-thaipusam')).toBe(false);
    expect(kedah.some((e) => e.id === 'ph-kedah-bday')).toBe(true);
    const q = filterEvents({ state: 'Selangor', toggles: DEFAULT_TOGGLES, query: 'wesak' });
    expect(q.length).toBeGreaterThan(0);
    expect(q.every((e) => /wesak/i.test(`${e.title} ${e.note}`))).toBe(true);
  });
  it('indexes multi-day events on every date', () => {
    const map = buildDateLookup(BASE_EVENTS.filter((e) => e.id === 'sch-t1-b'));
    expect(map.get('2027-03-06')).toHaveLength(1);
    expect(map.get('2027-03-14')).toHaveLength(1);
    expect(map.get('2027-03-15')).toBeUndefined();
  });
});

describe('sync urls', () => {
  it('builds Google and Outlook deep links with exclusive end', () => {
    const ev = BASE_EVENTS.find((e) => e.id === 'sch-t1-b')!;
    const g = new URL(buildSyncUrl(ev, 'google'));
    expect(g.searchParams.get('dates')).toBe('20270306/20270315');
    const o = new URL(buildSyncUrl(ev, 'outlook'));
    expect(o.hostname).toBe('outlook.live.com');
    expect(o.searchParams.get('enddt')).toBe('2027-03-15');
    expect(new URL(buildSyncUrl(ev, 'office365')).hostname).toBe('outlook.office.com');
  });
});

describe('feed', () => {
  it('rejects unknown states and honours exclusions', () => {
    expect(buildFeed({ state: 'Atlantis', cats: ['public'], plan: ['public'], exclude: [] })).toBeNull();
    const all = buildFeed({ state: 'Selangor', cats: ['public'], plan: ['public'], exclude: [] })!;
    const less = buildFeed({ state: 'Selangor', cats: ['public'], plan: ['public'], exclude: ['ph-merdeka'] })!;
    expect(all).toContain('Merdeka');
    expect(less).not.toContain('Merdeka');
    expect(all).toContain('REFRESH-INTERVAL');
  });
  it('never exposes the personal category through the public feed', () => {
    expect(parseFeedParams(new URLSearchParams('cats=public,personal')).cats).toEqual(['public']);
  });
});

describe('settings', () => {
  it('sanitises hostile or corrupted input', () => {
    const s = sanitize({ state: '<script>', template: 'x', owner: 'a'.repeat(500), leaveBudget: 9999, custom: [{ id: 1 }, { id: 'c', title: 't', start: 'nope' }] });
    expect(s.state).toBe(DEFAULT_SETTINGS.state);
    expect(s.template).toBe('nordic');
    expect(s.owner.length).toBe(80);
    expect(s.leaveBudget).toBe(30);
    expect(s.custom).toEqual([]);
  });
  it('lets a shared link override saved preferences', () => {
    const s = loadSettings('?s=Kedah&t=heritage&o=Aisyah&c=public,leave');
    expect(s.state).toBe('Kedah');
    expect(s.template).toBe('heritage');
    expect(s.owner).toBe('Aisyah');
    expect(s.toggles).toMatchObject({ public: true, leave: true, school: false, personal: false });
  });
});

describe('friendly touches', () => {
  it('maps holidays to emoji with a safe fallback', async () => {
    const { emojiFor } = await import('../../private/src/lib/emoji');
    expect(emojiFor('Deepavali')).toBe('🪔');
    expect(emojiFor('Chinese New Year (Day 1)')).toBe('🏮');
    expect(emojiFor('Something unknown')).toBe('📅');
  });
  it('greets by Malaysia local time (UTC+8)', async () => {
    const { greeting } = await import('../../private/src/lib/emoji');
    expect(greeting(new Date('2027-01-01T00:00:00Z')).text).toBe('Selamat pagi'); // 08:00 MYT
    expect(greeting(new Date('2027-01-01T09:00:00Z')).text).toBe('Selamat petang'); // 17:00 MYT
    expect(greeting(new Date('2027-01-01T16:00:00Z')).text).toBe('Selamat malam'); // 00:00 MYT
  });
});

describe('feed origin', () => {
  it('never hands out a login-protected or local address', async () => {
    const { feedOrigin, PUBLIC_ORIGIN } = await import('../../private/src/lib/config');
    const L = (hostname: string) => ({ hostname, origin: `https://${hostname}` });
    expect(feedOrigin(L('mycalendar-sync-git-branch-team.vercel.app'))).toBe(PUBLIC_ORIGIN);
    expect(feedOrigin(L('mycalendar-sync-4nb878lqg-my-ketapang.vercel.app'))).toBe(PUBLIC_ORIGIN);
    expect(feedOrigin({ hostname: 'localhost', origin: 'http://localhost:5173' })).toBe(PUBLIC_ORIGIN);
    expect(feedOrigin(L('calendar.example.my'))).toBe('https://calendar.example.my');
  });
});

describe('PETRONAS replacement leave', () => {
  it('has the 20 listed dates, opt-in, and reaches the feed only when selected', () => {
    const PETRONAS_LEAVE = petEvents();
    expect(PETRONAS_LEAVE).toHaveLength(20);
    expect(new Set(PETRONAS_LEAVE.map((e) => e.start)).size).toBe(20);
    expect(PETRONAS_LEAVE.every((e) => e.start.startsWith('2027-'))).toBe(true);
    expect(DEFAULT_TOGGLES.petronas).toBe(false);
    const off = filterEvents({ state: 'Selangor', toggles: DEFAULT_TOGGLES });
    expect(off.some((e) => e.cat === 'petronas')).toBe(false);
    const on = filterEvents({ state: 'Selangor', toggles: { ...DEFAULT_TOGGLES, petronas: true }, pet: petEvents() });
    expect(on.filter((e) => e.cat === 'petronas')).toHaveLength(20);
    const ics = buildFeed({ state: 'Selangor', cats: ['petronas'], plan: ['public'], exclude: [] }, petEvents());
    expect(ics).toContain('PETRONAS Replacement Leave');
    expect((ics ?? '').match(/BEGIN:VEVENT/g)).toHaveLength(20);
  });
});

describe('PETRONAS leave overlap notes', () => {
  it('names the public holiday it shares a day with, per state', () => {
    const get = (state: string, iso: string) => filterEvents({ state, toggles: { ...DEFAULT_TOGGLES, petronas: true }, pet: petEvents() }).find((e) => e.id === `pet-${iso}`);
    expect(get('Selangor', '2027-05-20')?.note).toContain('Wesak');
    expect(get('Selangor', '2027-06-08')?.note).not.toContain('Same day');
    expect(get('Kedah', '2027-01-01')?.note).not.toContain('Same day');
    expect(get('Selangor', '2027-01-01')?.note).toContain("New Year");
  });
});

describe('Smart Leave Planner follows chosen categories', () => {
  it('only counts public holidays and weekends by default', () => {
    const off = makeOffDay('Selangor');
    expect(off('2027-03-10')).toBe(true); // Raya
    expect(off('2027-04-30')).toBe(false); // PET-only day
    expect(off('2027-08-16')).toBe(false);
  });
  it('counts PETRONAS leave, school breaks and personal dates when asked', () => {
    expect(makeOffDay('Selangor', { cats: ['public', 'petronas'], pet: petEvents() })('2027-04-30')).toBe(true);
    const school = BASE_EVENTS.find((e) => e.cat === 'school' && e.start !== e.end && appliesToState(e, 'Selangor'))!;
    expect(makeOffDay('Selangor')(school.start)).toBe(dow(school.start) === 6 || dow(school.start) === 0 || makeOffDay('Selangor')(school.start));
    expect(makeOffDay('Selangor', { cats: ['public', 'school'] })(school.start)).toBe(true);
    const mine = [{ id: 'p1', title: 'Wedding', start: '2027-06-15', end: '2027-06-15', cat: 'personal' as const, states: 'ALL' as const, note: '' }];
    expect(makeOffDay('Selangor', { cats: ['personal'], custom: mine })('2027-06-15')).toBe(true);
    expect(makeOffDay('Selangor', { cats: ['public'], custom: mine })('2027-06-15')).toBe(false);
  });
  it('ignores trips the planner itself saved, so it never feeds on its own output', () => {
    const trip = [{ id: 'plan-2027-06-15-2027-06-20', title: 'Trip', start: '2027-06-15', end: '2027-06-20', cat: 'personal' as const, states: 'ALL' as const, note: '' }];
    expect(makeOffDay('Selangor', { cats: ['personal'], custom: trip })('2027-06-16')).toBe(false);
  });
  it('a PET day beside a weekend makes a long weekend only when counted', () => {
    const base = naturalStats('Selangor').longWeekends;
    expect(naturalStats('Selangor', { cats: ['public', 'petronas'], pet: petEvents() }).longWeekends).toBeGreaterThan(base);
  });
  it('sanitizes saved planner categories', () => {
    expect(sanitize({ planCats: ['public', 'petronas', 'bogus', 'leave'] }).planCats).toEqual(['public', 'petronas']);
    expect(sanitize({}).planCats).toEqual(['public']);
  });
});

describe('long breaks (school holidays)', () => {
  it('finds bridges longer than 17 days when school breaks count', () => {
    const longest = Math.max(...findBridges('Selangor', 5, { cats: ['public', 'school'] }).map((b) => b.length));
    expect(longest).toBeGreaterThan(17);
  });
  it('counting school breaks never lowers the best plan', () => {
    for (const budget of [4, 8, 14]) {
      const a = planLeave('Selangor', budget, { cats: ['public'] }).totalDaysOff;
      const b = planLeave('Selangor', budget, { cats: ['public', 'school'] }).totalDaysOff;
      expect(b).toBeGreaterThanOrEqual(a);
    }
  });
});

describe('feed leave tips follow the planner', () => {
  const tips = (plan: string) => (buildFeed(parseFeedParams(new URLSearchParams(`state=Selangor&cats=leave${plan}`))) ?? '').match(/UID:[^\r\n]+/g) ?? [];
  it('defaults to public holidays only and omits pc from the URL', () => {
    expect(buildFeedUrlQuery({ state: 'Selangor', cats: ['leave'], plan: ['public'], exclude: [] })).not.toContain('pc=');
    expect(tips('')).toEqual(tips('&pc=public'));
  });
  it('matches the app when school breaks / PETRONAS are counted', () => {
    const q = buildFeedUrlQuery({ state: 'Selangor', cats: ['leave'], plan: ['public', 'petronas'], exclude: [] });
    expect(q).toContain('pc=public%2Cpetronas');
    const ids = (plan: string) => tips(plan).map((u) => u.replace(/^UID:/, '').split('@')[0].replace(/-\d{4}-\d{2}-\d{2}$/, '')).sort();
    for (const plan of ['public,school', 'public,petronas', 'public,school,kpm-extra,petronas']) {
      const inApp = filterEvents({ state: 'Selangor', toggles: { ...DEFAULT_TOGGLES, public: false, school: false, 'kpm-extra': false, petronas: false, personal: false }, planCats: plan.split(',') as never, pet: petEvents() }).map((e) => e.id).sort();
      expect(ids(`&pc=${plan}`)).toEqual(inApp);
    }
    expect(ids('&pc=public,school')).not.toEqual(ids(''));
  });
  it('never lets personal dates reach the feed through pc', () => {
    expect(parseFeedParams(new URLSearchParams('pc=public,personal,bogus')).plan).toEqual(['public']);
    const q = buildFeedUrlQuery({ state: 'Selangor', cats: ['leave'], plan: ['public', 'personal'], exclude: [] });
    expect(q).not.toContain('personal');
  });
});

describe('Excel export', () => {
  it('crc32 and serial dates are right', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    expect(excelSerial('2027-01-01')).toBe(46388);
    expect(excelSerial('2000-03-01')).toBe(36586);
  });
  it('writes a well-formed zip with the OOXML parts, escaping hostile text', () => {
    const evs = [{ id: 'a', title: '=HYPERLINK("x")<&>', start: '2027-01-01', end: '2027-01-02', cat: 'public' as const, states: 'ALL' as const, note: 'n' }];
    const bytes = buildSheetXlsx('Me & Co', 'Selangor', evs);
    const text = new TextDecoder('latin1').decode(bytes);
    expect(text.startsWith('PK\u0003\u0004')).toBe(true);
    for (const part of ['[Content_Types].xml', 'xl/workbook.xml', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml']) expect(text).toContain(part);
    expect(text).toContain('&lt;&amp;&gt;');
    expect(text).toContain('t="inlineStr"');
    expect(sheetFileName('Pulau Pinang')).toBe('mycal-2027-pulau-pinang.xlsx');
  });
});
