import { useCallback, useEffect, useState } from 'react';
import { parseSettings, type Settings } from './settings';

const KEY = 'noteorious.settings';

function initial(): Settings {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked in private browsing.
  }
  return parseSettings(raw);
}

export function useSettings() {
  const [settings, setSettings] = useState(initial);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // Not being able to save is not worth breaking the app over.
    }
  }, [settings]);
  const update = useCallback((change: (s: Settings) => Partial<Settings>) => {
    setSettings((s) => ({ ...s, ...change(s) }));
  }, []);
  return [settings, update] as const;
}
