import { useEffect, useState } from 'react';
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

type Device = 'pc' | 'phone';

export function FloatingSync({ state, cats, plan, excluded, onToast }: Props) {
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState<Device | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => { setOpen(false); setDevice(null); };

  const query = buildFeedUrlQuery({ state, cats, plan, exclude: excluded.slice(0, 120) });
  const base = `${feedOrigin(location)}/api/calendar.ics?${query}`;
  const webcal = base.replace(/^https?:/, 'webcal:');
  const googleAdd = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;
  const googleFromUrl = 'https://calendar.google.com/calendar/u/0/r/settings/addbyurl';
  const downloadUrl = `${base}&dl=1`;
  const feedName = encodeURIComponent(`MYCal 2027 · ${state}`);
  const outlookLive = `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(base)}&name=${feedName}`;
  const outlook365 = `https://outlook.office.com/calendar/0/addfromweb?url=${encodeURIComponent(base)}&name=${feedName}`;
  const isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent);

  const copy = async (msg: string) => {
    try { await navigator.clipboard.writeText(base); onToast(msg); } catch { onToast('Copy failed — use “Copy URL” in the calendar card'); }
  };

  return (
    <>
      <button type="button" className="fab-sync" onClick={() => setOpen(true)} aria-label="Add to my calendar">
        <span aria-hidden="true">📲</span> <span className="fab-label">Add to calendar</span>
      </button>
      {open && (
        <div className="fab-backdrop" onClick={close}>
          <div className="fab-sheet" role="dialog" aria-modal="true" aria-label="Add to calendar" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="fab-x" onClick={close} aria-label="Close">✕</button>
            {!device ? (
              <>
                <h3>Where will you add it? 🗓️</h3>
                <p className="card-sub">We’ll show the steps that work for your device ({state}).</p>
                <div className="fab-choices">
                  <button type="button" className="fab-choice" onClick={() => setDevice('pc')}><span>💻</span><strong>PC / Laptop</strong><small>Google Calendar, one tap to confirm</small></button>
                  <button type="button" className="fab-choice" onClick={() => setDevice('phone')}><span>📱</span><strong>Phone</strong><small>iPhone or Android</small></button>
                </div>
              </>
            ) : device === 'pc' ? (
              <>
                <h3>💻 PC / Laptop</h3>
                <p className="card-sub">Pick your calendar app. Each one asks you to confirm once, then it keeps itself updated.</p>
                <div className="fab-apps">
                  <a className="btn btn-primary" href={googleAdd} target="_blank" rel="noopener noreferrer" onClick={() => { void copy('Opening Google Calendar — URL also copied'); }}>🟦 Google Calendar</a>
                  <a className="btn" href={outlookLive} target="_blank" rel="noopener noreferrer" onClick={() => { void copy('Opening Outlook — URL also copied'); }}>📧 Outlook.com / Hotmail</a>
                  <a className="btn" href={outlook365} target="_blank" rel="noopener noreferrer" onClick={() => { void copy('Opening Outlook 365 — URL also copied'); }}>🏢 Microsoft 365 (work / school)</a>
                  <a className="btn" href={webcal}>🍎 Apple Calendar / Outlook desktop</a>
                  <a className="btn" href={downloadUrl}>⬇ Any other app (.ics file)</a>
                  <button type="button" className="btn" onClick={() => { void copy('Feed URL copied'); }}>🔗 Copy feed URL</button>
                </div>
                <p className="card-sub">Google steps: press <strong>Add</strong>, then look under <em>Other calendars</em> and scroll to <strong>January 2027</strong>. Didn’t work? <a href={googleFromUrl} target="_blank" rel="noopener noreferrer">Open Google “From URL”</a> and paste the copied URL.</p>
                <button type="button" className="mini-btn" onClick={() => setDevice(null)}>← Back</button>
              </>
            ) : (
              <>
                <h3>📱 Phone</h3>
                {isIos ? (
                  <>
                    <ol className="card-sub fab-steps">
                      <li>Press the button — iPhone asks to <strong>Subscribe</strong>.</li>
                      <li>Tap <strong>Subscribe</strong>, then <strong>Done</strong>. Events appear in Calendar.</li>
                    </ol>
                    <a className="btn btn-primary" href={webcal}>Subscribe on iPhone</a>
                    <p className="card-sub">Prefer Google Calendar? Add it from a computer once; it syncs to your phone.</p>
                  </>
                ) : (
                  <>
                    <ol className="card-sub fab-steps">
                      <li>Press the button to download the calendar file.</li>
                      <li>Open the file. Your phone asks <em>which account</em> to add it to.</li>
                      <li>Pick your Google account and tap <strong>Add / Import</strong>.</li>
                    </ol>
                    <a className="btn btn-primary" href={downloadUrl}>⬇ Download &amp; add events</a>
                    <p className="card-sub">The Google Calendar app can’t subscribe to web links — that’s Google’s limit. Adding it once from a computer also syncs to your phone.</p>
                  </>
                )}
                <button type="button" className="mini-btn" onClick={() => setDevice(null)}>← Back</button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
