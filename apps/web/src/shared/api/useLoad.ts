import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { dropPrefetched, peekPrefetched, type PrefetchKey } from './client';

type Resource<T> =
  { status: 'loading' } | { status: 'error'; error: unknown } | { status: 'ready'; data: T };

type LoadOptions = {
  /**
   * Re-run `load` in the background every `liveMs` while the tab is visible,
   * and once more when the tab becomes visible again. The page keeps showing
   * the old data during the refresh (no skeleton), a failed refresh is ignored,
   * and identical JSON does not re-render.
   */
  liveMs?: number;
  /**
   * What `load` requests, for pages whose data index.html asks for early. When that data has already
   * arrived, the first render shows it at once instead of a skeleton.
   */
  prefetched?: PrefetchKey;
};

export function useLoad<T>(load: (signal: AbortSignal) => Promise<T>, options: LoadOptions = {}) {
  const [revision, reload] = useReducer((current: number) => current + 1, 0);
  const [settled, setSettled] = useState<
    { load: typeof load; revision: number; resource: Resource<T> } | undefined
  >(() => {
    const data = options.prefetched && peekPrefetched<T>(options.prefetched);
    return data === undefined ? undefined : { load, revision, resource: { status: 'ready', data } };
  });
  // The load that the early data already answers: its effect has nothing to fetch.
  const answered = useRef(settled && { load, revision, key: options.prefetched! });
  useEffect(() => {
    const early = answered.current;
    if (early?.load === load && early.revision === revision) {
      dropPrefetched(early.key);
      return;
    }
    const controller = new AbortController();
    const settle = (resource: Resource<T>) => {
      if (!controller.signal.aborted) setSettled({ load, revision, resource });
    };
    void load(controller.signal).then(
      (data) => settle({ status: 'ready', data }),
      (error: unknown) => settle({ status: 'error', error }),
    );
    return () => controller.abort();
  }, [load, revision]);

  const resource: Resource<T> =
    settled?.load === load && settled.revision === revision
      ? settled.resource
      : { status: 'loading' };

  // Silent refresh: swap in new data for the current load/revision only.
  const silent = useRef<AbortController>();
  const refresh = useCallback(() => {
    silent.current?.abort();
    const controller = new AbortController();
    silent.current = controller;
    void load(controller.signal).then(
      (data) => {
        if (controller.signal.aborted) return;
        setSettled((current) => {
          if (!current || current.load !== load || current.revision !== revision) return current;
          if (current.resource.status === 'ready' && sameJson(current.resource.data, data))
            return current;
          return { load, revision, resource: { status: 'ready', data } };
        });
      },
      () => undefined,
    );
  }, [load, revision]);
  useEffect(() => () => silent.current?.abort(), [refresh]);

  const liveMs = options.liveMs;
  const ready = resource.status === 'ready';
  useEffect(() => {
    if (!liveMs || !ready || typeof document === 'undefined') return;
    const tick = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const timer = window.setInterval(tick, liveMs);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [liveMs, ready, refresh]);

  return { resource, reload, refresh };
}

function sameJson(a: unknown, b: unknown): boolean {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}
