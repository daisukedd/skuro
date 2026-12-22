import { useEffect, useRef, useState } from 'react';
import { saveSettings, SETTINGS_KEY, withDefaults, type Settings } from '../../shared/settings.ts';

export function useSettings(initial: Settings) {
  const [settings, setSettings] = useState(initial);
  const pendingWrites = useRef(0);

  // Follows external changes, such as the keyboard shortcut. The popup's own writes are ignored so
  // that a stale value does not move a slider while it is dragged.
  useEffect(() => {
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>) => {
      const change = changes[SETTINGS_KEY];
      if (change && pendingWrites.current === 0) setSettings(withDefaults(change.newValue));
    };
    chrome.storage.local.onChanged.addListener(onChanged);
    return () => {
      chrome.storage.local.onChanged.removeListener(onChanged);
    };
  }, []);

  const update = (next: Settings) => {
    setSettings(next);
    pendingWrites.current++;
    void saveSettings(next).finally(() => {
      pendingWrites.current--;
    });
  };

  return [settings, update] as const;
}
