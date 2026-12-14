const RULES: [RegExp, string][] = [
  [/new year's day|^tahun baru$/i, '🎆'], [/chinese new year|tahun baru cina|cuti tambahan kpm: (chinese|cny|tahun baru cina|selepas tahun baru cina)/i, '🏮'], [/aidilfitri/i, '🌙'],
  [/haji|aidiladha|arafat|arafah/i, '🐐'], [/wesak/i, '🪷'], [/deepavali/i, '🪔'], [/christmas|krismas/i, '🎄'],
  [/merdeka|national day|hari kebangsaan|malaysia day|hari malaysia/i, '🇲🇾'], [/thaipusam/i, '🔱'], [/labour|hari pekerja/i, '🛠️'],
  [/muharram|maulidur|israk|nuzul/i, '🕌'], [/gawai|kaamatan|harvest/i, '🌾'], [/good friday|jumaat agung/i, '✝️'],
  [/birthday|installation|sultan|raja|governor|yang di-pertuan|keputeraan|pertabalan|yang di-pertua/i, '👑'], [/federal territory|wilayah persekutuan|sarawak day|hari sarawak|heritage city|warisan dunia/i, '🏙️'],
  [/school year begins|sesi persekolahan.*bermula/i, '🎒'], [/year-end|akhir tahun/i, '🏖️'], [/leave tip|tip cuti/i, '🌴'], [/break|school|kpm|cuti penggal|cuti pertengahan/i, '🏫'],
];

export function emojiFor(title: string, fallback = '📅'): string {
  return RULES.find(([re]) => re.test(title))?.[1] ?? fallback;
}

/** Friendly Bahasa Malaysia greeting by Malaysia local hour. */
export function greeting(now: Date = new Date(), lang: 'en' | 'ms' = 'ms'): { text: string; icon: string } {
  const h = new Date(now.getTime() + 8 * 3_600_000).getUTCHours();
  const ms = lang === 'ms';
  if (h < 5) return { text: ms ? 'Selamat malam' : 'Good night', icon: '🌙' };
  if (h < 12) return { text: ms ? 'Selamat pagi' : 'Good morning', icon: '🌤️' };
  if (h < 15) return { text: ms ? 'Selamat tengah hari' : 'Good afternoon', icon: '☀️' };
  if (h < 19) return { text: ms ? 'Selamat petang' : 'Good evening', icon: '🌇' };
  return { text: ms ? 'Selamat malam' : 'Good night', icon: '🌙' };
}
