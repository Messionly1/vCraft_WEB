import { useEffect, useRef } from 'react';
import { useToast } from '../ui/Toast';

/**
 * Toast what changed between two background refreshes (`useLoad(load, { liveMs })`).
 * The first data after a (re)load is only the baseline, so the user's own action, which reloads the
 * page, is never announced back to them. At most 3 lines per refresh.
 */
export function useLiveNews<T>(data: T | undefined, diff: (before: T, after: T) => string[]) {
  const toast = useToast();
  const previous = useRef<T>();
  const latestDiff = useRef(diff);
  latestDiff.current = diff;
  useEffect(() => {
    const before = previous.current;
    previous.current = data;
    if (before === undefined || data === undefined || before === data) return;
    for (const line of latestDiff.current(before, data).slice(0, 3)) toast.success(line);
  }, [data, toast]);
}
