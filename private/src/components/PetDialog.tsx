import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n';
import type { UnlockResult } from '../lib/petClient';

interface Props {
  open: boolean;
  onClose: () => void;
  onUnlock: (password: string) => Promise<UnlockResult>;
  onDone: () => void;
}

/** Password prompt for the PETRONAS replacement leave. The server checks the password; nothing is stored here. */
export function PetDialog({ open, onClose, onUnlock, onDone }: Props) {
  const { t } = useLang();
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setPw(''); setError(null); setBusy(false);
    setTimeout(() => input.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pw || busy) return;
    setBusy(true); setError(null);
    const r = await onUnlock(pw);
    setBusy(false);
    if (r.ok) { setPw(''); onDone(); return; }
    setPw('');
    setError(r.reason === 'wrong' ? t('Wrong password — please try again.') : r.reason === 'unavailable' ? t('PETRONAS leave isn’t switched on for this site yet.') : t('Couldn’t reach the server. Check your connection and try again.'));
    input.current?.focus();
  };

  return (
    <div className="fab-backdrop" onClick={onClose}>
      <form className="fab-sheet" role="dialog" aria-modal="true" aria-labelledby="pet-title" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <button type="button" className="fab-x" onClick={onClose} aria-label={t('Close')}>✕</button>
        <h3 id="pet-title">🔒 {t('PETRONAS replacement leave')}</h3>
        <p className="card-sub">{t('This list is for PET staff. Enter the password to see it.')}</p>
        <label className="field-label" htmlFor="pet-pw">{t('Password')}</label>
        <input id="pet-pw" ref={input} type="password" autoComplete="off" value={pw} maxLength={200} onChange={(e) => setPw(e.target.value)} aria-invalid={!!error} aria-describedby={error ? 'pet-err' : undefined} />
        {error && <p id="pet-err" className="card-sub pet-error" role="alert">{error}</p>}
        <div className="sync-controls">
          <button type="submit" className="btn btn-primary" disabled={!pw || busy}>{busy ? t('Checking…') : t('Unlock')}</button>
          <button type="button" className="btn" onClick={onClose}>{t('Cancel')}</button>
        </div>
      </form>
    </div>
  );
}
