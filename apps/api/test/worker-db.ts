export const defaultDatabaseUrl =
  'postgresql://vcraft:vcraft@127.0.0.1:15433/vcraft_test?connect_timeout=2';

export function workerSchema(worker = process.env.VITEST_POOL_ID ?? '1') {
  if (!/^[1-9]\d*$/.test(worker)) throw new Error('Invalid Vitest pool ID');
  return `test_w${worker}`;
}

export function workerDatabaseUrl(databaseUrl: string, schema: string) {
  const url = new URL(databaseUrl);
  url.searchParams.set('schema', schema);
  return url.toString();
}
