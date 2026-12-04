import { useCallback, useEffect, useState } from 'react';
import { loadSettings, saveSettings, shareQuery, type Settings } from '../lib/settings';

export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const patch = useCallback((p: Partial<Settings>) => setSettings((s) => ({ ...s, ...p })), []);

  useEffect(() => {
    saveSettings(settings);
    // keep the address bar a shareable link of the current view
    history.replaceState(null, '', `?${shareQuery(settings)}`);
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  return [settings, patch];
}
