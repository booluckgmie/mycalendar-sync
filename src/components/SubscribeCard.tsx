import { useState } from 'react';
import { feedOrigin } from '../lib/config';
import { buildFeedUrlQuery } from '../lib/feed';
import type { Category } from '../types';

interface Props {
  state: string;
  cats: Category[];
  excluded: string[];
  onToast: (m: string) => void;
}

export function SubscribeCard({ state, cats, excluded, onToast }: Props) {
  const [open, setOpen] = useState(false);
  const query = buildFeedUrlQuery({ state, cats, exclude: excluded.slice(0, 120) });
  const httpsUrl = `${feedOrigin(location)}/api/calendar.ics?${query}`;
  const webcal = httpsUrl.replace(/^https?:/, 'webcal:');
  const googleAdd = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;

  const copy = async () => {
    try { await navigator.clipboard.writeText(httpsUrl); onToast('Feed URL copied'); } catch { onToast('Copy failed — select the URL manually'); }
  };

  return (
    <section className="auto-sync-bar subscribe" data-tour="subscribe">
      <div className="auto-sync-top">
        <div>
          <div className="sync-status-text">📡 Live calendar feed — subscribe once, stay updated</div>
          <div className="sync-sub-text">One link for Google, Apple or Outlook. Your state, categories and unticked events are baked in; changes to the dataset flow in automatically.</div>
        </div>
        <div className="sync-controls">
          <a className="btn btn-primary" href={googleAdd} target="_blank" rel="noopener noreferrer">Add to Google Calendar</a>
          <a className="btn" href={webcal}>Apple / Outlook (webcal)</a>
          <button type="button" className="btn" onClick={copy}>Copy URL</button>
          <button type="button" className="mini-btn" onClick={() => setOpen((o) => !o)}>{open ? 'Hide' : 'Show'} URL</button>
        </div>
      </div>
      {open && <input className="feed-url mono" readOnly value={httpsUrl} onFocus={(e) => e.currentTarget.select()} aria-label="Feed URL" />}
      <p className="card-sub" style={{ marginTop: 8 }}>
        <strong>After you press the button:</strong> confirm “Add” in the Google tab. The feed shows up as its own calendar under <em>Other calendars</em> (left side) — make sure it’s ticked, and scroll to <strong>January 2027</strong>, where the first holiday is. Google can take a few minutes to a few hours to fill it in.
      </p>
    </section>
  );
}
