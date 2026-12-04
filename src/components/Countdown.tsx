import { useMemo } from 'react';
import { useNow } from '../hooks/useNow';
import { formatDate, todayInMalaysia } from '../lib/dates';
import { holidaysFor } from '../lib/events';
import { emojiFor } from '../lib/emoji';

export function Countdown({ state }: { state: string }) {
  const now = useNow(1000);
  const today = todayInMalaysia(now);
  const upcoming = useMemo(
    () => holidaysFor(state).filter((e) => e.end >= today).sort((a, b) => a.start.localeCompare(b.start)),
    [state, today],
  );
  const next = upcoming[0];

  if (!next) {
    return (
      <div className="card countdown">
        <div className="eyebrow">Next holiday</div>
        <div className="cd-title">That&apos;s a wrap on 2027 🎉</div>
        <p className="card-sub">All 2027 public holidays for {state} are behind us.</p>
      </div>
    );
  }

  const happeningNow = next.start <= today;
  const ms = Math.max(0, new Date(`${next.start}T00:00:00+08:00`).getTime() - now.getTime());
  const s = Math.floor(ms / 1000);
  const parts: [number, string][] = [[Math.floor(s / 86400), 'days'], [Math.floor((s % 86400) / 3600), 'hrs'], [Math.floor((s % 3600) / 60), 'min'], [s % 60, 'sec']];

  return (
    <div className="card countdown">
      <div className="eyebrow">{happeningNow ? 'Happening today' : `Next holiday in ${state}`}</div>
      <div className="cd-title"><span aria-hidden>{emojiFor(next.title)}</span> {next.title}</div>
      <div className="card-sub">{formatDate(next.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
      {!happeningNow && (
        <div className="cd-clock" aria-label={`${parts[0][0]} days until ${next.title}`}>
          {parts.map(([v, l]) => (
            <div key={l} className="cd-cell"><strong>{String(v).padStart(2, '0')}</strong><span>{l}</span></div>
          ))}
        </div>
      )}
      {upcoming.length > 1 && (
        <div className="cd-next">
          Then: {upcoming.slice(1, 4).map((e) => `${e.title} (${formatDate(e.start, { day: 'numeric', month: 'short' })})`).join(' · ')}
        </div>
      )}
    </div>
  );
}
