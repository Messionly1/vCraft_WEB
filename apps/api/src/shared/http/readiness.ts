const READINESS_TIMEOUT_MS = 7500;

/** Return a diagnostic safe to expose in Docker health logs, or undefined when ready. */
export async function readinessFailure(
  url: string,
  timeoutMs = READINESS_TIMEOUT_MS,
): Promise<string | undefined> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      redirect: 'error',
    });
    if (!response.ok) return `Health endpoint returned HTTP ${response.status}`;

    const body = (await response.json()) as {
      status?: unknown;
      db?: unknown;
      redis?: unknown;
    } | null;
    if (
      (body?.status !== 'ok' && body?.status !== 'degraded') ||
      typeof body.db !== 'boolean' ||
      typeof body.redis !== 'boolean'
    ) {
      return 'Invalid health response';
    }
    if (body.status === 'ok' && body.db && body.redis) return;
    return `Not ready (PostgreSQL: ${body.db ? 'up' : 'down'}, Redis: ${body.redis ? 'up' : 'down'})`;
  } catch (error) {
    if (error instanceof Error && error.name === 'TimeoutError') return 'Health request timed out';
    if (error instanceof SyntaxError) return 'Invalid health response';
    return 'Health endpoint unavailable';
  }
}

if (require.main === module) {
  const port = process.env.PORT ?? '3000';
  void readinessFailure(`http://127.0.0.1:${port}/api/v1/health`).then((failure) => {
    if (!failure) return;
    console.error(failure);
    process.exitCode = 1;
  });
}
