import type { CalEvent } from '../types.js';

/** Date the dataset was last reviewed. Used as DTSTAMP so feeds stay stable. */
export const DATA_UPDATED = '2026-12-04';

const A = ['Kedah', 'Kelantan', 'Terengganu'];
const B = ['Kuala Lumpur', 'Putrajaya', 'Labuan', 'Selangor', 'Johor', 'Pulau Pinang', 'Perak', 'Negeri Sembilan', 'Melaka', 'Pahang', 'Perlis', 'Sabah', 'Sarawak'];

const ph = (id: string, title: string, start: string, states: 'ALL' | string[], note: string, end = start): CalEvent =>
  ({ id: `ph-${id}`, title, start, end, cat: 'public', states, note });
const sch = (id: string, title: string, start: string, end: string, states: string[], note: string): CalEvent =>
  ({ id: `sch-${id}`, title, start, end, cat: 'school', states, note });
const kx = (id: string, title: string, start: string, end: string, states: string[], note: string): CalEvent =>
  ({ id: `kpm-${id}`, title, start, end, cat: 'kpm-extra', states, note });

/** PETRONAS (PET staff) replacement leave days, 2027. Opt-in via the "petronas" category. */
const PET_LEAVE: Array<[number, number[]]> = [
  [1, [1, 22]], [2, [1, 5, 8, 9, 24]], [3, [10, 11]], [4, [30]], [5, [17, 20]], [6, [7, 8]],
  [8, [16, 31]], [9, [16]], [10, [28]], [12, [24, 31]],
];
const pad = (n: number) => String(n).padStart(2, '0');
export const PETRONAS_LEAVE: CalEvent[] = PET_LEAVE.flatMap(([m, days]) =>
  days.map((day): CalEvent => {
    const iso = `2027-${pad(m)}-${pad(day)}`;
    return { id: `pet-${iso}`, title: 'PETRONAS Replacement Leave', start: iso, end: iso, cat: 'petronas', states: 'ALL', note: 'PETRONAS (PET staff) replacement leave.' };
  }));

export const BASE_EVENTS: CalEvent[] = [
  ph('ny', "New Year's Day", '2027-01-01', ['Kuala Lumpur', 'Putrajaya', 'Labuan', 'Selangor', 'Pulau Pinang', 'Perak', 'Negeri Sembilan', 'Melaka', 'Pahang', 'Sabah', 'Sarawak'], 'Observed in 11 states & Federal Territories.'),
  ph('israk-jan', 'Israk and Mikraj', '2027-01-06', ['Kedah', 'Negeri Sembilan', 'Perlis', 'Terengganu'], 'State holiday in Kedah, Negeri Sembilan, Perlis & Terengganu.'),
  ph('ns', "Yang di-Pertuan Besar Negeri Sembilan's Birthday", '2027-01-14', ['Negeri Sembilan'], 'Negeri Sembilan state holiday.'),
  ph('thaipusam', 'Thaipusam', '2027-01-22', ['Johor', 'Kuala Lumpur', 'Putrajaya', 'Selangor', 'Pulau Pinang', 'Perak', 'Negeri Sembilan'], 'Observed in Johor, KL, Putrajaya, Selangor, Penang, Perak & NS.'),
  ph('ft', 'Federal Territory Day', '2027-02-01', ['Kuala Lumpur', 'Putrajaya', 'Labuan'], 'Observed in W.P. Kuala Lumpur, Putrajaya & Labuan.'),
  ph('cny-1', 'Chinese New Year (Day 1)', '2027-02-06', 'ALL', 'Nationwide public holiday.'),
  ph('cny-2', 'Chinese New Year (Day 2)', '2027-02-07', 'ALL', 'Second day of Chinese New Year.'),
  ph('cny-rep', 'Chinese New Year Replacement Holiday', '2027-02-08', ['Kuala Lumpur', 'Putrajaya', 'Labuan', 'Selangor', 'Pulau Pinang', 'Perak', 'Negeri Sembilan', 'Melaka', 'Pahang', 'Perlis', 'Sabah', 'Sarawak', 'Kelantan', 'Terengganu'], 'Replacement / state holiday arrangement.'),
  ph('cny-johor', 'Chinese New Year Additional / Replacement Holiday (Johor)', '2027-02-09', ['Johor'], 'Johor holiday schedule.'),
  ph('nuzul', 'Nuzul Al-Quran', '2027-02-24', ['Kuala Lumpur', 'Putrajaya', 'Labuan', 'Selangor', 'Pulau Pinang', 'Perak', 'Perlis', 'Kelantan', 'Terengganu', 'Pahang'], 'Observed in 10 states & Federal Territories.'),
  ph('ter-inst', 'Installation of the Sultan of Terengganu', '2027-03-04', ['Terengganu'], 'Terengganu state holiday.'),
  ph('raya-1', 'Hari Raya Aidilfitri (Day 1)', '2027-03-10', 'ALL', 'Tentative date subject to moon sighting.'),
  ph('raya-2', 'Hari Raya Aidilfitri (Day 2)', '2027-03-11', 'ALL', 'Tentative date subject to moon sighting.'),
  ph('johor-bday', "Sultan of Johor's Birthday", '2027-03-23', ['Johor'], 'Johor state holiday.'),
  ph('good-fri', 'Good Friday', '2027-03-26', ['Sabah', 'Sarawak'], 'Sabah & Sarawak public holiday.'),
  ph('sabah-gov', "Sabah Governor's Birthday", '2027-03-30', ['Sabah'], 'Sabah state holiday.'),
  ph('labour', 'Labour Day', '2027-05-01', 'ALL', 'Nationwide public holiday.'),
  ph('arafat', 'Arafat Day', '2027-05-16', ['Kelantan', 'Terengganu'], 'Observed in Kelantan & Terengganu.'),
  ph('perlis-bday', "Raja of Perlis's Birthday", '2027-05-17', ['Perlis'], 'Perlis state holiday.'),
  ph('haji-1', 'Hari Raya Haji / Aidiladha', '2027-05-17', 'ALL', 'Nationwide public holiday (subject to official confirmation).'),
  ph('haji-2', 'Hari Raya Haji (Second Day)', '2027-05-18', ['Kedah', 'Kelantan', 'Perlis', 'Terengganu'], 'Observed in Kedah, Kelantan, Perlis & Terengganu.'),
  ph('wesak', 'Wesak Day', '2027-05-20', 'ALL', 'Nationwide public holiday.'),
  ph('kaamatan-1', 'Harvest Festival (Kaamatan) Day 1', '2027-05-30', ['Sabah', 'Labuan'], 'Sabah & Labuan.'),
  ph('kaamatan-2', 'Harvest Festival (Kaamatan) Day 2', '2027-05-31', ['Sabah', 'Labuan'], 'Sabah & Labuan.'),
  ph('gawai-1', 'Gawai Dayak Day 1', '2027-06-01', ['Sarawak'], 'Sarawak public holiday.'),
  ph('gawai-2', 'Gawai Dayak Day 2', '2027-06-02', ['Sarawak'], 'Sarawak public holiday.'),
  ph('muharram', 'Awal Muharram (Maal Hijrah)', '2027-06-06', 'ALL', 'Nationwide Islamic New Year holiday.'),
  ph('agong', "Yang di-Pertuan Agong's Birthday", '2027-06-07', 'ALL', 'Nationwide public holiday.'),
  ph('kedah-bday', "Sultan of Kedah's Birthday", '2027-06-20', ['Kedah'], 'Kedah state holiday.'),
  ph('penang-hc', 'George Town World Heritage City Day', '2027-07-07', ['Pulau Pinang'], 'Penang state holiday.'),
  ph('penang-gov', "Penang Governor's Birthday", '2027-07-10', ['Pulau Pinang'], 'Penang state holiday.'),
  ph('sarawak-day', 'Sarawak Day', '2027-07-22', ['Sarawak'], 'Sarawak public holiday.'),
  ph('pahang-bday', "Sultan of Pahang's Birthday", '2027-07-30', ['Pahang'], 'Pahang state holiday.'),
  ph('maulidur', 'Maulidur Rasul (Prophet Muhammad’s Birthday)', '2027-08-15', 'ALL', 'Nationwide public holiday.'),
  ph('melaka-gov', "Melaka Governor's Birthday", '2027-08-24', ['Melaka'], 'Melaka state holiday.'),
  ph('merdeka', 'National Day (Merdeka Day)', '2027-08-31', 'ALL', '70th Merdeka nationwide public holiday.'),
  ph('malaysia-day', 'Malaysia Day', '2027-09-16', 'ALL', 'Nationwide public holiday.'),
  ph('kel-1', "Sultan of Kelantan's Birthday (Day 1)", '2027-09-29', ['Kelantan'], 'Kelantan state holiday.'),
  ph('kel-2', "Sultan of Kelantan's Birthday (Day 2)", '2027-09-30', ['Kelantan'], 'Kelantan state holiday.'),
  ph('swk-gov', "Sarawak Governor's Birthday", '2027-10-09', ['Sarawak'], 'Sarawak state holiday.'),
  ph('deepavali', 'Deepavali', '2027-10-28', ['Kuala Lumpur', 'Putrajaya', 'Labuan', 'Selangor', 'Johor', 'Pulau Pinang', 'Perak', 'Negeri Sembilan', 'Melaka', 'Pahang', 'Perlis', 'Sabah', 'Kedah', 'Kelantan', 'Terengganu'], 'Observed across Malaysia except Sarawak.'),
  ph('perak-bday', "Sultan of Perak's Birthday", '2027-11-05', ['Perak'], 'Perak state holiday.'),
  ph('sel-bday', "Sultan of Selangor's Birthday", '2027-12-11', ['Selangor'], 'Selangor state holiday.'),
  ph('xmas', 'Christmas Day', '2027-12-25', 'ALL', 'Nationwide public holiday.'),

  { id: 'sch-start', title: 'KPM 2027 School Year Begins', start: '2027-01-04', end: '2027-01-04', cat: 'school', states: 'ALL', note: 'Session starts Monday, 4 Jan 2027 for Group A & B.' },
  sch('t1-a', 'KPM Term 1 Break (Group A)', '2027-03-05', '2027-03-13', A, '9 days (5–13 Mar 2027).'),
  sch('t1-b', 'KPM Term 1 Break (Group B)', '2027-03-06', '2027-03-14', B, '9 days (6–14 Mar 2027).'),
  sch('mid-a', 'KPM Mid-Year Break (Group A)', '2027-05-21', '2027-06-05', A, '16 days (21 May–5 Jun 2027).'),
  sch('mid-b', 'KPM Mid-Year Break (Group B)', '2027-05-22', '2027-06-06', B, '16 days (22 May–6 Jun 2027).'),
  sch('t2-a', 'KPM Term 2 Break (Group A)', '2027-08-27', '2027-09-04', A, '9 days (27 Aug–4 Sep 2027).'),
  sch('t2-b', 'KPM Term 2 Break (Group B)', '2027-08-28', '2027-09-05', B, '9 days (28 Aug–5 Sep 2027).'),
  sch('end-a', 'KPM Year-End School Break (Group A)', '2027-12-03', '2027-12-31', A, '29 days (3–31 Dec 2027).'),
  sch('end-b', 'KPM Year-End School Break (Group B)', '2027-12-04', '2027-12-31', B, '28 days (4–31 Dec 2027).'),

  kx('cny-b', 'Cuti Tambahan KPM: Chinese New Year (Group B)', '2027-02-05', '2027-02-05', B, 'Pre-CNY additional KPM holiday (5 Feb).'),
  kx('cny-b2', 'Cuti Tambahan KPM: CNY Post-Break (Group B)', '2027-02-09', '2027-02-12', B, '9–12 Feb 2027 for Group B.'),
  kx('cny-a', 'Cuti Tambahan KPM: Chinese New Year (Group A)', '2027-02-09', '2027-02-11', A, '9–11 Feb 2027 for Group A.'),
  kx('wesak-b', 'Cuti Tambahan KPM: Wesak Day (Group B)', '2027-05-21', '2027-05-21', B, 'Friday, 21 May 2027 for Group B.'),
  kx('deepavali-b', 'Cuti Tambahan KPM: Deepavali (Group B)', '2027-10-27', '2027-10-27', [...B.filter((s) => s !== 'Sarawak'), 'Kedah'], '27 Oct 2027 additional KPM school holiday.'),
  ...PETRONAS_LEAVE,
];
