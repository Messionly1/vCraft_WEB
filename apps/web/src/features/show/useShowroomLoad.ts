import { useEffect, useRef, useState } from 'react';
import { dropPrefetched, peekPrefetched, type PrefetchKey } from '../../shared/api/client';

type Load<T> = (signal: AbortSignal) => Promise<T>;
type Result<T> = { data: T; error?: never } | { data?: never; error: unknown };

/** `prefetched`: what `load` requests, when index.html asks for it early (see useLoad). */
export function useShowroomLoad<T>(load: Load<T>, prefetched?: PrefetchKey) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<
    { load: Load<T>; attempt: number; result: Result<T> } | undefined
  >(() => {
    const data = prefetched && peekPrefetched<T>(prefetched);
    return data === undefined ? undefined : { load, attempt, result: { data } };
  });
  const answered = useRef(state && { load, attempt, key: prefetched! });

  useEffect(() => {
    const early = answered.current;
    if (early?.load === load && early.attempt === attempt) {
      dropPrefetched(early.key);
      return;
    }
    const controller = new AbortController();
    void load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ load, attempt, result: { data } });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setState({ load, attempt, result: { error } });
      },
    );
    return () => controller.abort();
  }, [load, attempt]);

  return {
    result: state?.load === load && state.attempt === attempt ? state.result : undefined,
    retry: () => setAttempt((value) => value + 1),
  };
}
