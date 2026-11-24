import { useEffect, useState } from 'react';

type Load<T> = (signal: AbortSignal) => Promise<T>;
type Result<T> = { data: T; error?: never } | { data?: never; error: unknown };

export function useShowroomLoad<T>(load: Load<T>) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ load: Load<T>; attempt: number; result: Result<T> }>();

  useEffect(() => {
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
