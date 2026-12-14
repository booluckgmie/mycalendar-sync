import { useCallback, useEffect, useMemo, useState } from 'react';
import { weekendDays } from './data/states';
import { Controls } from './components/Controls';
import { PetDialog } from './components/PetDialog';
import { usePet } from './hooks/usePet';
import { Countdown } from './components/Countdown';
import { EventPanel } from './components/EventPanel';
import { FloatingSync } from './components/FloatingSync';
import { Header } from './components/Header';
import { LeavePlanner } from './components/LeavePlanner';
import { MonthGrid } from './components/MonthGrid';
import { PrintSheet } from './components/PrintSheet';
import { Stats } from './components/Stats';
import { SubscribeCard } from './components/SubscribeCard';
import { SyncBar } from './components/SyncBar';
import { Toast } from './components/Toast';
import { Tour, hasSeenTour } from './components/Tour';
import { useNow } from './hooks/useNow';
import { greeting } from './lib/emoji';
import { useSettings } from './hooks/useSettings';
import { useSyncQueue } from './hooks/useSyncQueue';
import { useLang } from './i18n';
import { useToast } from './hooks/useToast';
import { eventSpansDate, buildDateLookup, filterEvents, ALL_CATEGORIES, CAT_META } from './lib/events';
import { buildIcs, icsFileName } from './lib/ics';
import { buildSheetXlsx, sheetFileName } from './lib/exportSheet';
import { shareQuery } from './lib/settings';
import type { CalEvent, Category, ViewMode } from './types';

export function App() {
  const [settings, patch] = useSettings();
  const [view, setView] = useState<ViewMode>('interactive');
  const [query, setQuery] = useState('');
  const [focusedDate, setFocusedDate] = useState<string | null>(null);
  const [paceMs, setPaceMs] = useState(1200);
  const { t, lang } = useLang();
  const { message, show } = useToast();
  const [tourOpen, setTourOpen] = useState(() => !hasSeenTour());
  const hello = greeting(useNow(60_000), lang);
  const queue = useSyncQueue(settings.target, paceMs);

  const pet = usePet();
  const [petAsk, setPetAsk] = useState(false);
  const { state, custom, disabled } = settings;
  // PETRONAS leave only counts while unlocked, whatever was saved before.
  const toggles = useMemo(() => ({ ...settings.toggles, petronas: settings.toggles.petronas && pet.unlocked }), [settings.toggles, pet.unlocked]);
  const planCats = useMemo(() => (pet.unlocked ? settings.planCats : settings.planCats.filter((c) => c !== 'petronas')), [settings.planCats, pet.unlocked]);
  const onPlanCats = useCallback((next: Category[]) => patch({ planCats: !pet.unlocked && settings.planCats.includes('petronas') ? [...next, 'petronas'] : next }), [patch, pet.unlocked, settings.planCats]);
  const disabledSet = useMemo(() => new Set(disabled), [disabled]);
  const filtered = useMemo(() => filterEvents({ state, toggles, query, custom, planCats, lang, pet: pet.events }), [state, toggles, query, custom, planCats, lang, pet.events]);
  const active = useMemo(() => filtered.filter((e) => !disabledSet.has(e.id)), [filtered, disabledSet]);
  const dateMap = useMemo(() => buildDateLookup(active), [active]);
  const weekend = useMemo(() => weekendDays(state), [state]);
  const listed = useMemo(() => (focusedDate ? filtered.filter((e) => eventSpansDate(e, focusedDate)) : filtered), [filtered, focusedDate]);
  const feedPlanCats = useMemo(() => planCats.filter((c) => c !== 'personal'), [planCats]);
  const feedCats = useMemo(() => ALL_CATEGORIES.filter((c) => toggles[c] && c !== 'personal'), [toggles]);

  useEffect(() => { document.title = `MYCal 2027 · ${state}`; }, [state]);

  const toggle = useCallback((id: string) => patch({ disabled: disabledSet.has(id) ? disabled.filter((x) => x !== id) : [...disabled, id] }), [patch, disabledSet, disabled]);
  const toggleAll = useCallback((enable: boolean) => {
    const ids = new Set(filtered.map((e) => e.id));
    patch({ disabled: enable ? disabled.filter((id) => !ids.has(id)) : [...new Set([...disabled, ...ids])] });
  }, [patch, filtered, disabled]);

  const addPersonal = useCallback((evs: CalEvent[]) => patch({ custom: [...custom, ...evs.filter((e) => !custom.some((c) => c.id === e.id))] }), [patch, custom]);
  const removePersonal = useCallback((id: string) => patch({ custom: custom.filter((e) => e.id !== id) }), [patch, custom]);
  const existingIds = useMemo(() => new Set(custom.map((e) => e.id)), [custom]);

  const downloadXlsx = () => {
    if (!active.length) return show(t('Select at least one event first.'));
    const blob = new Blob([buildSheetXlsx(settings.owner, state, active, t)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = sheetFileName(state);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    show(t('Exported {n} events to Excel', { n: active.length }));
  };

  const downloadIcs = () => {
    if (!active.length) return show(t('Select at least one event first.'));
    const blob = new Blob([buildIcs(active, { calendarName: `${settings.owner || 'MYCal'} · 2027` })], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = icsFileName(state);
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    show(t('Exported {n} events (.ics)', { n: active.length }));
  };

  const print = () => {
    setView('print');
    setTimeout(() => window.print(), 250);
  };

  const share = async () => {
    const url = `${location.origin}${location.pathname}?${shareQuery(settings)}`;
    try { await navigator.clipboard.writeText(url); show(t('Link copied — it opens with your state, template and filters')); } catch { show(t('Copy failed — copy the address bar URL instead')); }
  };

  return (
    <>
      <Header view={view} onView={setView} theme={settings.theme} onTheme={(theme) => patch({ theme })} onPrint={print} onIcs={downloadIcs} onShare={share} onTour={() => setTourOpen(true)} />
      <main className="container">
        <Controls settings={settings} patch={patch} query={query} onQuery={setQuery} active={active.length} total={filtered.length} petUnlocked={pet.unlocked} onPetUnlock={() => setPetAsk(true)} onPetLock={pet.lock} />

        {view !== 'print' && (
          <>
            <p className="greeting"><span aria-hidden>{hello.icon}</span> <strong>{hello.text}!</strong> {t('Here’s what’s coming up in {state}.', { state })}</p>
            <section className="hero-grid" data-tour="hero">
              <Countdown state={state} />
              <Stats state={state} planCats={planCats} custom={custom} pet={pet.events} />
            </section>
          </>
        )}

        {view === 'interactive' && (
          <>
            <SubscribeCard state={state} cats={feedCats} plan={feedPlanCats} pk={pet.token} excluded={disabled} onToast={show} />
            <SyncBar queue={queue} active={active} target={settings.target} paceMs={paceMs} onPace={setPaceMs} onToast={show} />
            <section className="workspace">
              <div className="card" data-tour="grid">
                <div className="card-header">
                  <div>
                    <div className="card-title">{t('2027 Interactive Year Grid')}</div>
                    <div className="card-sub">{t('Click a highlighted date to filter the list.')}</div>
                  </div>
                  <button type="button" className="btn" onClick={() => setView('print')}>{t('Open print studio')}</button>
                </div>
                <div className="months-grid">
                  {Array.from({ length: 12 }, (_, m) => (
                    <MonthGrid key={m} monthIndex={m} dateMap={dateMap} weekend={weekend} variant="interactive" focusedDate={focusedDate} onDayClick={(iso) => setFocusedDate((d) => (d === iso ? null : iso))} />
                  ))}
                </div>
                <div className="legend grid-legend">
                  {(['public', 'kpm-extra', 'school', 'leave', 'petronas', 'personal'] as const).filter((c) => c !== 'petronas' || pet.unlocked).map((c) => <span key={c}><i className={`dot cat-${c}`} /> {t(CAT_META[c].label)}</span>)}
                </div>
              </div>
              <EventPanel events={listed} disabled={disabledSet} target={settings.target} queue={queue} focusedDate={focusedDate} onClearFocus={() => setFocusedDate(null)} onToggle={toggle} onToggleAll={toggleAll} onAdd={(e) => addPersonal([e])} onRemove={removePersonal} onToast={show} />
            </section>
          </>
        )}

        {view === 'planner' && (
          <LeavePlanner state={state} budget={settings.leaveBudget} onBudget={(leaveBudget) => patch({ leaveBudget })} planCats={planCats} onPlanCats={onPlanCats} petUnlocked={pet.unlocked} pet={pet.events} custom={custom} target={settings.target} existingIds={existingIds} onAddPersonal={addPersonal} onToast={show} />
        )}

        {view === 'print' && (
          <section className="print-studio">
            <div className="print-toolbar">
              <div><strong>{t('Personal printable sheet')}</strong><span className="card-sub" style={{ marginLeft: 8 }}>{t('Reflects your template, state, personal dates and ticked items.')}</span></div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="btn" onClick={() => setView('interactive')}>{t('Back to interactive')}</button>
                <button type="button" className="btn" onClick={downloadXlsx} data-testid="xlsx">📊 {t('Download Excel (.xlsx)')}</button>
                <button type="button" className="btn btn-primary" onClick={() => window.print()}>{t('Print / Save as PDF')}</button>
              </div>
            </div>
            <PrintSheet owner={settings.owner} state={state} template={settings.template} events={active} />
          </section>
        )}
      </main>
      <footer className="footer">{t('Dates are tentative until officially gazetted — religious holidays depend on moon sighting. Built for Malaysia 2027.')}</footer>
      <FloatingSync state={state} cats={feedCats} plan={feedPlanCats} pk={pet.token} excluded={disabled} onToast={show} />
      <PetDialog open={petAsk} onClose={() => setPetAsk(false)} onUnlock={pet.unlock} onDone={() => { setPetAsk(false); patch({ toggles: { ...settings.toggles, petronas: true } }); show(t('PETRONAS leave unlocked')); }} />
      <Toast message={message} />
      <Tour open={tourOpen} state={state} onState={(s) => patch({ state: s })} onView={setView} onClose={(done) => { setTourOpen(false); if (done) show(t('You’re all set — enjoy 2027! 🎉')); }} />
    </>
  );
}
