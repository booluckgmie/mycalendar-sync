import { dowShort, monthName, YEAR, daysInMonth, isoOf } from '../lib/dates';
import { useLang } from '../i18n';
import type { CalEvent, Category } from '../types';

const PRIORITY: Category[] = ['personal', 'public', 'petronas', 'kpm-extra', 'school', 'leave'];

export function topCategory(evs: CalEvent[]): Category {
  return PRIORITY.find((c) => evs.some((e) => e.cat === c)) ?? evs[0].cat;
}

interface Props {
  monthIndex: number;
  dateMap: Map<string, CalEvent[]>;
  weekend: number[];
  variant: 'interactive' | 'print';
  focusedDate?: string | null;
  onDayClick?: (iso: string) => void;
}

export function MonthGrid({ monthIndex, dateMap, weekend, variant, focusedDate, onDayClick }: Props) {
  const { t } = useLang();
  const firstDay = new Date(Date.UTC(YEAR, monthIndex, 1)).getUTCDay();
  const total = daysInMonth(YEAR, monthIndex);
  let marked = 0;
  const cells: React.ReactNode[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(<div key={`b${i}`} className="day-cell" aria-hidden />);
  for (let d = 1; d <= total; d++) {
    const iso = isoOf(YEAR, monthIndex, d);
    const evs = dateMap.get(iso) ?? [];
    const isWeekend = weekend.includes((firstDay + d - 1) % 7);
    const cls = ['day-cell', isWeekend ? 'weekend' : ''];
    if (evs.length) {
      marked++;
      cls.push('has-event', `cat-${topCategory(evs)}`);
    }
    if (variant === 'interactive' && focusedDate === iso) cls.push('active-focus');
    const label = evs.length ? `${iso}: ${evs.map((e) => e.title).join(', ')}` : iso;
    if (variant === 'interactive' && evs.length) {
      cells.push(
        <button type="button" key={iso} className={cls.join(' ')} title={label} aria-label={label} aria-pressed={focusedDate === iso} onClick={() => onDayClick?.(iso)}>
          {d}
        </button>,
      );
    } else {
      cells.push(<div key={iso} className={cls.join(' ')} title={label}>{d}</div>);
    }
  }

  if (variant === 'print') {
    return (
      <div className="print-month-card">
        <div className="print-month-title"><span>{monthName(monthIndex)}</span><span>{marked ? `${marked}d` : ''}</span></div>
        <div className="dow-row">{dowShort().map((d, i) => <span key={i}>{d}</span>)}</div>
        <div className="days-grid">{cells}</div>
      </div>
    );
  }
  return (
    <div className="mini-month">
      <div className="mini-month-head"><span>{monthName(monthIndex)} {YEAR}</span><span className="mini-month-count">{t('{n} marked', { n: marked })}</span></div>
      <div className="dow-row">{dowShort().map((d, i) => <span key={i}>{d}</span>)}</div>
      <div className="days-grid">{cells}</div>
    </div>
  );
}
