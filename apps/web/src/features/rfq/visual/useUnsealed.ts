import { useEffect, useMemo } from 'react';
import { markOpened, unopened } from './rfqVisual';

/**
 * Bid versions (`bidId:version`) this Buyer sees for the first time on this device: their rows play the
 * break-the-seal reveal once. Computed once per set of versions, so re-renders (ticking a checkbox) keep it.
 */
export function useUnsealed(bids: { id: string; currentVersion: number }[] | undefined) {
  const signature = bids?.map(({ id, currentVersion }) => `${id}:${currentVersion}`).join('|') ?? '';
  const fresh = useMemo(
    () => (signature ? unopened(signature.split('|'), safeStorage()) : new Set<string>()),
    [signature],
  );
  useEffect(() => {
    if (signature) markOpened(signature.split('|'), safeStorage());
  }, [signature]);
  return fresh;
}

function safeStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
