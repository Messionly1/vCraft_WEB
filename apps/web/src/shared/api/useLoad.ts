import { useEffect, useReducer, useState } from 'react';

type Resource<T> =
  { status: 'loading' } | { status: 'error'; error: unknown } | { status: 'ready'; data: T };

export function useLoad<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [revision, reload] = useReducer((current: number) => current + 1, 0);
  const [settled, setSettled] = useState<{
    load: typeof load;
    revision: number;
    resource: Resource<T>;
  }>();
  useEffect(() => {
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
  return { resource, reload };
}
