import { useEffect, useRef, useState } from 'react';
import { saveSettings, SETTINGS_KEY, withDefaults, type Settings } from '../../shared/settings.ts';

export function useSettings(initial: Settings) {
  const [settings, setSettings] = useState(initial);
  const pendingWrites = useRef(0);

  // Acompanha mudanças externas, como o atalho de teclado. As escritas do próprio popup são
  // ignoradas para que um valor antigo não mova um controle durante o arraste.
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
