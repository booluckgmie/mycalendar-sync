import type { ThemeMode, ViewMode } from '../types';
import { ThemeToggle } from './ThemeToggle';

interface Props {
  view: ViewMode;
  onView: (v: ViewMode) => void;
  theme: ThemeMode;
  onTheme: (t: ThemeMode) => void;
  onPrint: () => void;
  onIcs: () => void;
  onShare: () => void;
  onTour: () => void;
}

export function Header({ view, onView, theme, onTheme, onPrint, onIcs, onShare, onTour }: Props) {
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
        <div className="mode-switch" role="tablist" aria-label="View" data-tour="tabs">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} className={`mode-btn${view === id ? ' active' : ''}`} onClick={() => onView(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="header-actions">
          <ThemeToggle theme={theme} onTheme={onTheme} />
          <button type="button" className="btn" onClick={onTour} title="Show the quick tour again">❓ Quick tour</button>
          <button type="button" className="btn" onClick={onShare} title="Copy a link that opens with your settings">🔗 Share</button>
          <button type="button" className="btn" onClick={onIcs} title="Download a calendar file (.ics) for any calendar app">⬇ Download</button>
          <button type="button" className="btn btn-gold" onClick={onPrint} data-tour="print" title="Print or save a yearly planner as PDF">🖨 Print</button>
        </div>
      </div>
    </header>
  );
}
