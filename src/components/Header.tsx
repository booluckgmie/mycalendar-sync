import type { ThemeMode, ViewMode } from '../types';

interface Props {
  view: ViewMode;
  onView: (v: ViewMode) => void;
  theme: ThemeMode;
  onTheme: (t: ThemeMode) => void;
  onPrint: () => void;
  onIcs: () => void;
  onShare: () => void;
}

const NEXT_THEME: Record<ThemeMode, ThemeMode> = { system: 'light', light: 'dark', dark: 'system' };
const THEME_ICON: Record<ThemeMode, string> = { system: '🖥️ Auto', light: '☀️ Light', dark: '🌙 Dark' };

export function Header({ view, onView, theme, onTheme, onPrint, onIcs, onShare }: Props) {
  const tabs: [ViewMode, string][] = [['interactive', 'Interactive 2027'], ['planner', 'Leave Planner'], ['print', 'Print Studio']];
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <div className="brand-mark">27</div>
          <div>
            <div className="brand-title">MYCal 2027</div>
            <div className="brand-sub">Holidays · KPM school calendar · Leave planner</div>
          </div>
        </div>
        <div className="mode-switch" role="tablist" aria-label="View">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} className={`mode-btn${view === id ? ' active' : ''}`} onClick={() => onView(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="header-actions">
          <button type="button" className="btn" onClick={() => onTheme(NEXT_THEME[theme])} aria-label="Change theme">{THEME_ICON[theme]}</button>
          <button type="button" className="btn" onClick={onShare}>🔗 Share</button>
          <button type="button" className="btn" onClick={onIcs}>⬇ .ICS</button>
          <button type="button" className="btn btn-gold" onClick={onPrint}>🖨 Print / PDF</button>
        </div>
      </div>
    </header>
  );
}
