import { useEffect, useState } from 'react';
import type { StatusResponse } from '../../shared/messages.ts';
import { getStatus } from '../chrome-api.ts';

/** `undefined` until the page answers, which may take a while if it is busy. */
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
