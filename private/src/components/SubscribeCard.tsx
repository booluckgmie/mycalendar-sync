import { useState } from 'react';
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

export function SubscribeCard({ state, cats, plan, pk, excluded, onToast }: Props) {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const query = buildFeedUrlQuery({ state, cats, plan, lang, pk: pk ?? undefined, exclude: excluded.slice(0, 120) });
  const httpsUrl = `${feedOrigin(location)}/api/private-calendar.ics?${query}`;
  const webcal = httpsUrl.replace(/^https?:/, 'webcal:');
  const googleAdd = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;

  const copy = async (msg = t('Feed URL copied')) => {
    try { await navigator.clipboard.writeText(httpsUrl); onToast(msg); } catch { onToast(t('Copy failed — select the URL manually')); }
  };
  // Google's "From URL" page: the reliable fallback if the one-click link doesn't take.
  const isPhone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const downloadUrl = `${feedOrigin(location)}/api/private-calendar.ics?${query}&dl=1`;
  const googleFromUrl = 'https://calendar.google.com/calendar/u/0/r/settings/addbyurl';

  return (
    <section className="auto-sync-bar subscribe" data-tour="subscribe">
      <div className="auto-sync-top">
        <div>
          <div className="sync-status-text">{t('📡 Live calendar feed — subscribe once, stay updated')}</div>
          <div className="sync-sub-text">{t('One link for Google, Apple or Outlook. Your state, categories and unticked events are baked in; changes to the dataset flow in automatically.')}</div>
        </div>
        <div className="sync-controls">
          <a className="btn btn-primary" href={googleAdd} target="_blank" rel="noopener noreferrer" onClick={() => { void copy(t('Opening Google Calendar — URL also copied, just in case')); }}>{t('Add to Google Calendar')}</a>
          <a className="btn" href={webcal}>{t('Apple / Outlook (webcal)')}</a>
          <button type="button" className="btn" onClick={() => { void copy(); }}>{t('Copy URL')}</button>
          <button type="button" className="mini-btn" onClick={() => setOpen((o) => !o)}>{open ? t('Hide URL') : t('Show URL')}</button>
        </div>
      </div>
      {open && <input className="feed-url mono" readOnly value={httpsUrl} onFocus={(e) => e.currentTarget.select()} aria-label={t('Feed URL')} />}
      {isPhone && (
        <div className="card-sub" style={{ marginTop: 8 }}>
          <p style={{ margin: '0 0 6px' }}>
            📱 <strong>{t('On a phone?')}</strong> {t('The Google Calendar app can’t subscribe to a web link — that only works on a computer. Use this instead: it downloads the events, your phone’s Calendar asks which account to add them to, and you tap Import / Add.')}
          </p>
          <a className="btn btn-primary" href={downloadUrl}>⬇ {t('Add events to my phone calendar')}</a>
        </div>
      )}
      <ol className="card-sub" style={{ marginTop: 8, paddingLeft: 20 }}>
        <li>{t('Press Add to Google Calendar — Google opens and asks you to confirm. Press Add (Google always needs this one tap; no website can skip it). This works on a computer; on a phone use the button above.')}</li>
        <li>{t('Find it under Other calendars on the left, make sure it’s ticked, then scroll to January 2027. It can take a few minutes to a few hours to fill in.')}</li>
        <li>
          {t('Nothing showed up?')} <a href={googleFromUrl} target="_blank" rel="noopener noreferrer">{t('Open Google’s “Add calendar → From URL”')}</a>, {t('paste the URL (we already copied it for you) and press Add calendar. Check you’re signed in to the Google account you want.')}
        </li>
      </ol>
    </section>
  );
}
