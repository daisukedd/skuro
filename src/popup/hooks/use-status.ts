import { useEffect, useState } from 'react';
import type { StatusResponse } from '../../shared/messages.ts';
import { getStatus } from '../chrome-api.ts';

/** `undefined` enquanto a página não responde, o que pode demorar se ela estiver ocupada. */
export function useStatus(tab: chrome.tabs.Tab | undefined): StatusResponse | null | undefined {
  const [status, setStatus] = useState<StatusResponse | null>();
  useEffect(() => {
    let active = true;
    void getStatus(tab).then((next) => {
      if (active) setStatus(next);
    });
    return () => {
      active = false;
    };
  }, [tab]);
  return status;
}
