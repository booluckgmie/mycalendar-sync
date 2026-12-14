import { useState } from 'react';
import { feedOrigin } from '../lib/config';
import { buildFeedUrlQuery } from '../lib/feed';
import type { Category } from '../types';

interface Props {
  state: string;
  cats: Category[];
  plan: Category[];
  excluded: string[];
  onToast: (m: string) => void;
}

export function SubscribeCard({ state, cats, plan, excluded, onToast }: Props) {
  const [open, setOpen] = useState(false);
  const query = buildFeedUrlQuery({ state, cats, plan, exclude: excluded.slice(0, 120) });
  const httpsUrl = `${feedOrigin(location)}/api/calendar.ics?${query}`;
  const webcal = httpsUrl.replace(/^https?:/, 'webcal:');
  const googleAdd = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;

  const copy = async (msg = 'Feed URL copied') => {
    try { await navigator.clipboard.writeText(httpsUrl); onToast(msg); } catch { onToast('Copy failed — select the URL manually'); }
  };
  // Google's "From URL" page: the reliable fallback if the one-click link doesn't take.
  const isPhone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const downloadUrl = `${feedOrigin(location)}/api/calendar.ics?${query}&dl=1`;
  const googleFromUrl = 'https://calendar.google.com/calendar/u/0/r/settings/addbyurl';

  return (
    <section className="auto-sync-bar subscribe" data-tour="subscribe">
      <div className="auto-sync-top">
        <div>
          <div className="sync-status-text">📡 Live calendar feed — subscribe once, stay updated</div>
          <div className="sync-sub-text">One link for Google, Apple or Outlook. Your state, categories and unticked events are baked in; changes to the dataset flow in automatically.</div>
        </div>
        <div className="sync-controls">
          <a className="btn btn-primary" href={googleAdd} target="_blank" rel="noopener noreferrer" onClick={() => { void copy('Opening Google Calendar — URL also copied, just in case'); }}>Add to Google Calendar</a>
          <a className="btn" href={webcal}>Apple / Outlook (webcal)</a>
          <button type="button" className="btn" onClick={() => { void copy(); }}>Copy URL</button>
          <button type="button" className="mini-btn" onClick={() => setOpen((o) => !o)}>{open ? 'Hide' : 'Show'} URL</button>
        </div>
      </div>
      {open && <input className="feed-url mono" readOnly value={httpsUrl} onFocus={(e) => e.currentTarget.select()} aria-label="Feed URL" />}
      {isPhone && (
        <div className="card-sub" style={{ marginTop: 8 }}>
          <p style={{ margin: '0 0 6px' }}>
            📱 <strong>On a phone?</strong> The Google Calendar app can’t subscribe to a web link — that only works on a computer. Use this instead: it downloads the events, your phone’s Calendar asks <em>which account</em> to add them to, and you tap <strong>Import / Add</strong>.
          </p>
          <a className="btn btn-primary" href={downloadUrl}>⬇ Add events to my phone calendar</a>
        </div>
      )}
      <ol className="card-sub" style={{ marginTop: 8, paddingLeft: 20 }}>
        <li>Press <strong>Add to Google Calendar</strong> — Google opens and asks you to confirm. Press <strong>Add</strong> (Google always needs this one tap; no website can skip it). This works on a computer; on a phone use the button above.</li>
        <li>Find it under <em>Other calendars</em> on the left, make sure it’s ticked, then scroll to <strong>January 2027</strong>. It can take a few minutes to a few hours to fill in.</li>
        <li>
          Nothing showed up? Open <a href={googleFromUrl} target="_blank" rel="noopener noreferrer">Google’s “Add calendar → From URL”</a>, paste the URL (we already copied it for you) and press <strong>Add calendar</strong>. Check you’re signed in to the Google account you want.
        </li>
      </ol>
    </section>
  );
}
