import { useLang } from '../i18n';
import type { ThemeMode } from '../types';

export const OPTIONS: { id: ThemeMode; icon: string; label: string; hint: string }[] = [
  { id: 'light', icon: '☀️', label: 'Light', hint: 'Bright background' },
  { id: 'system', icon: '🖥️', label: 'Auto', hint: 'Match my phone or computer' },
  { id: 'dark', icon: '🌙', label: 'Dark', hint: 'Easier on the eyes at night' },
];

/** Always-visible 3-way switch: Light · Auto · Dark. */
export function ThemeToggle({ theme, onTheme }: { theme: ThemeMode; onTheme: (t: ThemeMode) => void }) {
  const { t } = useLang();
  return (
    <div className="theme-toggle" role="radiogroup" aria-label={t('Colour theme')} data-tour="theme">
      {OPTIONS.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={theme === o.id} className={theme === o.id ? 'active' : ''} title={`${t(o.label)} — ${t(o.hint)}`} onClick={() => onTheme(o.id)}>
          <span aria-hidden>{o.icon}</span>
          <span className="theme-label">{t(o.label)}</span>
        </button>
      ))}
    </div>
  );
}
