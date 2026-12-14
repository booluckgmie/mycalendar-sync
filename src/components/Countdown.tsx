import { useMemo } from 'react';
import { useNow } from '../hooks/useNow';
import { formatDate, todayInMalaysia } from '../lib/dates';
import { holidaysFor } from '../lib/events';
import { emojiFor } from '../lib/emoji';
import { useLang } from '../i18n';

export function Countdown({ state }: { state: string }) {
  const { t, lang } = useLang();
  const now = useNow(1000);
  const today = todayInMalaysia(now);
  const upcoming = useMemo(
    () => holidaysFor(state, lang).filter((e) => e.end >= today).sort((a, b) => a.start.localeCompare(b.start)),
    [state, today, lang],
  );
  const next = upcoming[0];

  if (!next) {
    return (
      <div className="card countdown">
        <div className="eyebrow">{t('Next holiday')}</div>
        <div className="cd-title">{t("That's a wrap on 2027 🎉")}</div>
        <p className="card-sub">{t('All 2027 public holidays for {state} are behind us.', { state })}</p>
      </div>
    );
  }

  const happeningNow = next.start <= today;
  const ms = Math.max(0, new Date(`${next.start}T00:00:00+08:00`).getTime() - now.getTime());
  const s = Math.floor(ms / 1000);
  const parts: [number, string][] = [[Math.floor(s / 86400), t('days')], [Math.floor((s % 86400) / 3600), t('hrs')], [Math.floor((s % 3600) / 60), t('min')], [s % 60, t('sec')]];

  return (
    <div className="card countdown">
      <div className="eyebrow">{happeningNow ? t('Happening today') : t('Next holiday in {state}', { state })}</div>
      <div className="cd-title"><span aria-hidden>{emojiFor(next.title)}</span> {next.title}</div>
      <div className="card-sub">{formatDate(next.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
      {!happeningNow && (
        <div className="cd-clock" aria-label={t('{n} days until {title}', { n: parts[0][0], title: next.title })}>
          {parts.map(([v, l]) => (
            <div key={l} className="cd-cell"><strong>{String(v).padStart(2, '0')}</strong><span>{l}</span></div>
          ))}
        </div>
      )}
      {upcoming.length > 1 && (
        <div className="cd-next">
          {t('Then:')} {upcoming.slice(1, 4).map((e) => `${e.title} (${formatDate(e.start, { day: 'numeric', month: 'short' })})`).join(' · ')}
        </div>
      )}
    </div>
  );
}
