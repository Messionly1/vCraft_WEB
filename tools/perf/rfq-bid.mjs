/* global fetch, performance, process, console, URL */
// NFR-01.3: run only against a disposable, separately seeded API/database.
// PERF_API must target that API. The script creates drafts and bids, then accepts 20 bids.
const base = process.env.PERF_API;
if (!base) throw new Error('Set PERF_API to the isolated API base URL.');
const apiUrl = new URL(base);
if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(apiUrl.hostname.toLowerCase())) {
  throw new Error('PERF_API must target localhost (localhost, 127.0.0.1, or ::1).');
}
const password = process.env.PERF_DEMO_PASSWORD;
if (!password) throw new Error('Set PERF_DEMO_PASSWORD for the isolated seed.');

async function call(path, { method = 'GET', token, body } = {}) {
  const start = performance.now();
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = response.status === 204 ? null : await response.json();
  return { ms: performance.now() - start, status: response.status, data };
}

async function login(email) {
  const result = await call('/auth/login', { method: 'POST', body: { email, password } });
  if (result.status !== 200 || !result.data?.accessToken) {
    throw new Error(`Login failed for ${email}: HTTP ${result.status}`);
  }
  return result.data.accessToken;
}

function summary(name, samples, expected, limit) {
  const sorted = samples.map((sample) => sample.ms).sort((a, b) => a - b);
  const errors = samples.filter((sample) => sample.status !== expected);
  const row = {
    name,
    n: samples.length,
    p50: Math.round(sorted[Math.ceil(samples.length * 0.5) - 1]),
    p95: Math.round(sorted[Math.ceil(samples.length * 0.95) - 1]),
    max: Math.round(sorted.at(-1)),
    errorRate: `${errors.length}/${samples.length}`,
    statuses: [...new Set(samples.map((sample) => sample.status))],
    result:
      errors.length === 0 && sorted[Math.ceil(samples.length * 0.95) - 1] <= limit
        ? 'PASS'
        : 'FAIL',
  };
  console.log(JSON.stringify(row));
  return row;
}

async function batch(name, operations, expected, limit) {
  const samples = await Promise.all(operations.map((operation) => operation()));
  const row = summary(name, samples, expected, limit);
  if (row.errorRate !== `0/${samples.length}`) {
    throw new Error(
      `${name}: ${samples.find((sample) => sample.status !== expected)?.data?.code ?? 'unexpected status'}`,
    );
  }
  return samples;
}

const buyer = await login('buyer1@demo.vcraft.vn');
const artisans = await Promise.all(
  Array.from({ length: 20 }, (_, i) =>
    login(`artisan${String(i + 1).padStart(2, '0')}@demo.vcraft.vn`),
  ),
);
const own = await call('/me/quote-requests?status=SENT', { token: buyer });
const target = own.data?.items?.find(
  (item) => item.title === 'Quạt giấy thư pháp cho hội chợ xuân',
);
if (!target) throw new Error('The isolated RFQ seed is missing sent-1.');
const k3 = await call('/me/quote-requests?status=BIDDING', { token: buyer });
const sampleRequest = k3.data?.items?.find(
  (item) => item.title === 'Đặt 5.000 quạt giấy Chàng Sơn cho hội nghị',
);
if (!sampleRequest) throw new Error('The isolated RFQ seed is missing K3.');

await call('/quote-requests');
await call(`/quote-requests/${sampleRequest.id}`, { token: buyer });
await call(`/quote-requests/${sampleRequest.id}/bids`, { token: buyer });
await batch(
  'read board guest',
  Array.from({ length: 20 }, () => () => call('/quote-requests')),
  200,
  500,
);
await batch(
  'read board artisan',
  Array.from({ length: 20 }, () => () => call('/quote-requests', { token: artisans[0] })),
  200,
  500,
);
await batch(
  'read RFQ detail buyer',
  Array.from(
    { length: 20 },
    () => () => call(`/quote-requests/${sampleRequest.id}`, { token: buyer }),
  ),
  200,
  500,
);
await batch(
  'read bid comparison buyer',
  Array.from(
    { length: 20 },
    () => () => call(`/quote-requests/${sampleRequest.id}/bids`, { token: buyer }),
  ),
  200,
  500,
);
await batch(
  'read my RFQs buyer',
  Array.from({ length: 20 }, () => () => call('/me/quote-requests', { token: buyer })),
  200,
  500,
);
await batch(
  'read my bids artisan',
  Array.from({ length: 20 }, () => () => call('/me/bids', { token: artisans[0] })),
  200,
  500,
);

await batch(
  'write create RFQ draft',
  Array.from(
    { length: 20 },
    (_, i) => () =>
      call('/quote-requests', {
        method: 'POST',
        token: buyer,
        body: { title: `Benchmark RFQ ${process.pid}-${i}` },
      }),
  ),
  201,
  1000,
);

const completionDate = new Date(Date.now() + 25 * 86_400_000).toISOString().slice(0, 10);
await batch(
  'write submit bid',
  artisans.map(
    (token) => () =>
      call(`/quote-requests/${target.id}/bids`, {
        method: 'POST',
        token,
        body: { unitPrice: 50_000, quantity: 250, completionDate },
      }),
  ),
  201,
  1000,
);
const comparison = await call(`/quote-requests/${target.id}/bids`, { token: buyer });
if (comparison.status !== 200 || comparison.data?.items?.length !== 20) {
  throw new Error(
    `Expected exactly 20 submitted bids, got ${comparison.data?.items?.length ?? 'none'}.`,
  );
}
const selections = comparison.data.items.map((bid) => ({
  bidId: bid.id,
  seenVersion: bid.currentVersion,
}));
const accepted = await call(`/quote-requests/${target.id}/accept`, {
  method: 'POST',
  token: buyer,
  body: { selections },
});
summary('accept 20 bids', [accepted], 200, 2000);
if (accepted.status !== 200 || accepted.data?.allotments?.length !== 20) {
  throw new Error(
    `Accept failed: HTTP ${accepted.status}, ${accepted.data?.code ?? 'missing allotments'}`,
  );
}
