const RULES: [RegExp, string][] = [
  [/new year's day/i, '🎆'], [/chinese new year|cuti tambahan kpm: (chinese|cny)/i, '🏮'], [/aidilfitri/i, '🌙'],
  [/haji|aidiladha|arafat/i, '🐐'], [/wesak/i, '🪷'], [/deepavali/i, '🪔'], [/christmas/i, '🎄'],
  [/merdeka|national day|malaysia day/i, '🇲🇾'], [/thaipusam/i, '🔱'], [/labour/i, '🛠️'],
  [/muharram|maulidur|israk|nuzul/i, '🕌'], [/gawai|kaamatan|harvest/i, '🌾'], [/good friday/i, '✝️'],
  [/birthday|installation|sultan|raja|governor|yang di-pertuan/i, '👑'], [/federal territory|sarawak day|heritage city/i, '🏙️'],
  [/school year begins/i, '🎒'], [/year-end/i, '🏖️'], [/break|school|kpm/i, '🏫'], [/leave tip/i, '🌴'],
];

export function emojiFor(title: string, fallback = '📅'): string {
  return RULES.find(([re]) => re.test(title))?.[1] ?? fallback;
}

/** Friendly Bahasa Malaysia greeting by Malaysia local hour. */
export function greeting(now: Date = new Date()): { text: string; icon: string } {
  const h = new Date(now.getTime() + 8 * 3_600_000).getUTCHours();
  if (h < 5) return { text: 'Selamat malam', icon: '🌙' };
  if (h < 12) return { text: 'Selamat pagi', icon: '🌤️' };
  if (h < 15) return { text: 'Selamat tengah hari', icon: '☀️' };
  if (h < 19) return { text: 'Selamat petang', icon: '🌇' };
  return { text: 'Selamat malam', icon: '🌙' };
}
