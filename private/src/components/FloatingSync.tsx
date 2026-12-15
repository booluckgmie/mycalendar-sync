import { useEffect, useState } from 'react';
import { feedOrigin } from '../lib/config';
import { buildFeedUrlQuery } from '../lib/feed';
import { useLang } from '../i18n';
import type { Category } from '../types';

interface Props {
  state: string;
  cats: Category[];
  plan: Category[];
  pk: string | null;
  excluded: string[];
  onToast: (m: string) => void;
}

type Device = 'pc' | 'phone';

export function FloatingSync({ state, cats, plan, pk, excluded, onToast }: Props) {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState<Device | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => { setOpen(false); setDevice(null); };

  const query = buildFeedUrlQuery({ state, cats, plan, lang, pk: pk ?? undefined, exclude: excluded.slice(0, 120) });
  const base = `${feedOrigin(location)}/api/private-calendar.ics?${query}`;
  const webcal = base.replace(/^https?:/, 'webcal:');
  const googleAdd = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;
  const googleFromUrl = 'https://calendar.google.com/calendar/u/0/r/settings/addbyurl';
  const downloadUrl = `${base}&dl=1`;
  const feedName = encodeURIComponent(`MYCal 2027 · ${state}`);
  const outlookLive = `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(base)}&name=${feedName}`;
  const outlook365 = `https://outlook.office.com/calendar/0/addfromweb?url=${encodeURIComponent(base)}&name=${feedName}`;
  const isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent);

  const copy = async (msg: string) => {
    try { await navigator.clipboard.writeText(base); onToast(msg); } catch { onToast(t('Copy failed — use “Copy URL” in the calendar card')); }
  };

  return (
    <>
      <button type="button" className="fab-sync" onClick={() => setOpen(true)} aria-label={t('Add to calendar')}>
        <span aria-hidden="true">📲</span> <span className="fab-label">{t('Add to calendar')}</span>
      </button>
      {open && (
        <div className="fab-backdrop" onClick={close}>
          <div className="fab-sheet" role="dialog" aria-modal="true" aria-label={t('Add to calendar')} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="fab-x" onClick={close} aria-label={t('Close')}>✕</button>
            {!device ? (
              <>
                <h3>{t('Where will you add it? 🗓️')}</h3>
                <p className="card-sub">{t('We’ll show the steps that work for your device ({state}).', { state })}</p>
                <div className="fab-choices">
                  <button type="button" className="fab-choice" onClick={() => setDevice('pc')}><span>💻</span><strong>{t('PC / Laptop')}</strong><small>{t('Google Calendar, one tap to confirm')}</small></button>
                  <button type="button" className="fab-choice" onClick={() => setDevice('phone')}><span>📱</span><strong>{t('Phone')}</strong><small>{t('iPhone or Android')}</small></button>
                </div>
              </>
            ) : device === 'pc' ? (
              <>
                <h3>💻 {t('PC / Laptop')}</h3>
                <p className="card-sub">{t('Pick your calendar app. Each one asks you to confirm once, then it keeps itself updated.')}</p>
                <div className="fab-apps">
                  <a className="btn btn-primary" href={googleAdd} target="_blank" rel="noopener noreferrer" onClick={() => { void copy(t('Opening Google Calendar — URL also copied')); }}>🟦 Google Calendar</a>
                  <a className="btn" href={outlookLive} target="_blank" rel="noopener noreferrer" onClick={() => { void copy(t('Opening Outlook — URL also copied')); }}>📧 Outlook.com / Hotmail</a>
                  <a className="btn" href={outlook365} target="_blank" rel="noopener noreferrer" onClick={() => { void copy(t('Opening Outlook 365 — URL also copied')); }}>🏢 {t('Microsoft 365 (work / school)')}</a>
                  <a className="btn" href={webcal}>🍎 {t('Apple Calendar / Outlook desktop')}</a>
                  <a className="btn" href={downloadUrl}>⬇ {t('Any other app (.ics file)')}</a>
                  <button type="button" className="btn" onClick={() => { void copy(t('Feed URL copied')); }}>🔗 {t('Copy feed URL')}</button>
                </div>
                <p className="card-sub">{t('Google steps: press Add, then look under Other calendars and scroll to January 2027. Didn’t work?')} <a href={googleFromUrl} target="_blank" rel="noopener noreferrer">{t('Open Google “From URL”')}</a> {t('and paste the copied URL.')}</p>
                <button type="button" className="mini-btn" onClick={() => setDevice(null)}>← {t('Back')}</button>
              </>
            ) : (
              <>
                <h3>📱 {t('Phone')}</h3>
                {isIos ? (
                  <>
                    <ol className="card-sub fab-steps">
                      <li>{t('Press the button — iPhone asks to Subscribe.')}</li>
                      <li>{t('Tap Subscribe, then Done. Events appear in Calendar.')}</li>
                    </ol>
                    <a className="btn btn-primary" href={webcal}>{t('Subscribe on iPhone')}</a>
                    <p className="card-sub">{t('Prefer Google Calendar? Add it from a computer once; it syncs to your phone.')}</p>
                  </>
                ) : (
                  <>
                    <ol className="card-sub fab-steps">
                      <li>{t('Press the button to download the calendar file.')}</li>
                      <li>{t('Open the file. Your phone asks which account to add it to.')}</li>
                      <li>{t('Pick your Google account and tap Add / Import.')}</li>
                    </ol>
                    <a className="btn btn-primary" href={downloadUrl}>⬇ {t('Download & add events')}</a>
                    <p className="card-sub">{t('The Google Calendar app can’t subscribe to web links — that’s Google’s limit. Adding it once from a computer also syncs to your phone.')}</p>
                  </>
                )}
                <button type="button" className="mini-btn" onClick={() => setDevice(null)}>← {t('Back')}</button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
