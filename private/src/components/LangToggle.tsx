import { useLang } from '../i18n';
import type { Lang } from '../i18n/lang';

const OPTIONS: { id: Lang; label: string; name: string }[] = [
  { id: 'en', label: 'EN', name: 'English' },
  { id: 'ms', label: 'BM', name: 'Bahasa Malaysia' },
];

/** Always-visible language switch: EN · BM. */
export function LangToggle() {
  const { lang, setLang, t } = useLang();
  return (
    <div className="theme-toggle lang-toggle" role="radiogroup" aria-label={t('Language')} data-tour="lang">
      {OPTIONS.map((o) => (
        <button key={o.id} type="button" role="radio" lang={o.id} aria-checked={lang === o.id} className={lang === o.id ? 'active' : ''} title={o.name} onClick={() => setLang(o.id)}>
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
