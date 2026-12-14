import type { ThemeMode, ViewMode } from '../types';
import { useLang } from '../i18n';
import { LangToggle } from './LangToggle';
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
  const { t } = useLang();
  const tabs: [ViewMode, string][] = [['interactive', t('Interactive 2027')], ['planner', t('Leave Planner')], ['print', t('Print Studio')]];
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <div className="brand-mark">27</div>
          <div>
            <div className="brand-title">MYCal 2027</div>
            <div className="brand-sub">{t('Holidays · KPM school calendar · Leave planner')}</div>
          </div>
        </div>
        <div className="mode-switch" role="tablist" aria-label={t('View')} data-tour="tabs">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} className={`mode-btn${view === id ? ' active' : ''}`} onClick={() => onView(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="header-actions">
          <LangToggle />
          <ThemeToggle theme={theme} onTheme={onTheme} />
          <button type="button" className="btn" onClick={onTour} title={t('Show the quick tour again')}>❓ {t('Quick tour')}</button>
          <button type="button" className="btn" onClick={onShare} title={t('Copy a link that opens with your settings')}>🔗 {t('Share')}</button>
          <button type="button" className="btn" onClick={onIcs} title={t('Download a calendar file (.ics) for any calendar app')}>⬇ {t('Download')}</button>
          <button type="button" className="btn btn-gold" onClick={onPrint} data-tour="print" title={t('Print or save a yearly planner as PDF')}>🖨 {t('Print')}</button>
        </div>
      </div>
    </header>
  );
}
