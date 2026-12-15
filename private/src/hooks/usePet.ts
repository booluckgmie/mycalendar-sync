import { useCallback, useEffect, useState } from 'react';
import { restorePet, saveToken, savedToken, unlockPet, type UnlockResult } from '../lib/petClient';
import type { CalEvent } from '../types';

/** PETRONAS leave access: unlocked only after the server accepted the password (or a saved token). */
export function usePet() {
  const [token, setToken] = useState<string | null>(() => savedToken());
  const [events, setEvents] = useState<CalEvent[]>([]);

  useEffect(() => {
    if (!token) return;
    let live = true;
    restorePet(token).then((r) => {
      if (!live) return;
      if (r.status === 'ok') setEvents(r.events);
      else if (r.status === 'invalid') { saveToken(null); setToken(null); setEvents([]); }
    });
    return () => { live = false; };
  }, [token]);

  const unlock = useCallback(async (password: string): Promise<UnlockResult> => {
    const r = await unlockPet(password);
    if (r.ok) { saveToken(r.token); setToken(r.token); setEvents(r.events); }
    return r;
  }, []);

  const lock = useCallback(() => { saveToken(null); setToken(null); setEvents([]); }, []);

  return { unlocked: !!token && events.length > 0, token: token && events.length > 0 ? token : null, events, unlock, lock };
}
