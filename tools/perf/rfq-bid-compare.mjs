/* global fetch, performance, process, console, URL */
// NFR-01.3 contention comparison. Use only a disposable perf database with the perf seed.
const base = process.env.PERF_API;
const password = process.env.PERF_DEMO_PASSWORD;
if (!base || !password)
  throw new Error('Set PERF_API and PERF_DEMO_PASSWORD for the isolated seed.');
const apiUrl = new URL(base);
if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(apiUrl.hostname.toLowerCase())) {
  throw new Error('PERF_API must target localhost (localhost, 127.0.0.1, or ::1).');
}

async function api(path, method = 'GET', token, body) {
  const start = performance.now();
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  return { ms: performance.now() - start, status: response.status, data };
}

async function login(email) {
  const result = await api('/auth/login', 'POST', undefined, { email, password });
  if (result.status !== 200)
    throw new Error(`Login ${email}: ${result.status} ${result.data?.code}`);
  return result.data.accessToken;
}

function report(name, rows, expected, threshold) {
  const ms = rows.map((row) => row.ms).sort((a, b) => a - b);
  const errors = rows.filter((row) => row.status !== expected);
  const at = (fraction) => Math.round(ms[Math.ceil(ms.length * fraction) - 1]);
  const result = {
    name,
    n: rows.length,
    p50: at(0.5),
    p95: at(0.95),
    max: Math.round(ms.at(-1)),
    errors: errors.length,
    statuses: [...new Set(rows.map((row) => row.status))],
    pass: errors.length === 0 && at(0.95) <= threshold,
  };
  console.log(JSON.stringify(result));
  if (errors.length) throw new Error(`${name}: ${errors[0].status} ${errors[0].data?.code}`);
  return result;
}

function vnDate(daysFromNow) {
  return new Date(Date.now() + daysFromNow * 86_400_000).toLocaleDateString('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

const buyer = await login('buyer1@demo.vcraft.vn');
const artisans = await Promise.all(
  Array.from({ length: 20 }, (_, i) =>
    login(`artisan${String(i + 1).padStart(2, '0')}@demo.vcraft.vn`),
  ),
);
const categories = await api('/categories');
const categoryId = categories.data?.items?.[0]?.id;
if (!categoryId) throw new Error('Perf seed has no category.');
const run = `${Date.now()}-${process.pid}`;

async function createPublished(label) {
  const created = await api('/quote-requests', 'POST', buyer, {
    title: `Benchmark ${run} ${label}`,
    categoryId,
    quantity: 250,
    description: 'Yêu cầu riêng để đo độ trễ báo giá và chốt đơn với hai mươi xưởng.',
    bidDeadline: vnDate(7),
    deliveryDeadline: vnDate(25),
  });
  if (created.status !== 201)
    throw new Error(`Create ${label}: ${created.status} ${created.data?.code}`);
  const published = await api(`/quote-requests/${created.data.id}/publish`, 'POST', buyer);
  if (published.status !== 200)
    throw new Error(`Publish ${label}: ${published.status} ${published.data?.code}`);
  return created.data.id;
}

function submit(id, token) {
  return api(`/quote-requests/${id}/bids`, 'POST', token, {
    unitPrice: 50_000,
    quantity: 250,
    completionDate: vnDate(20),
  });
}

const sharedId = await createPublished('shared');
const distinctIds = [];
for (let i = 0; i < 20; i++) distinctIds.push(await createPublished(`distinct-${i}`));
const extraAcceptIds = [await createPublished('accept-2'), await createPublished('accept-3')];

// Warm the write route with a separate request that does not enter either measured group.
const warmId = await createPublished('warm');
const warm = await submit(warmId, artisans[0]);
if (warm.status !== 201) throw new Error(`Warm submit: ${warm.status} ${warm.data?.code}`);

console.log(JSON.stringify({ phase: 'same-start', at: new Date().toISOString() }));
const same = await Promise.all(artisans.map((token) => submit(sharedId, token)));
report('20 bids to same RFQ', same, 201, 1000);
console.log(JSON.stringify({ phase: 'same-end', at: new Date().toISOString() }));

console.log(JSON.stringify({ phase: 'distinct-start', at: new Date().toISOString() }));
const distinct = await Promise.all(artisans.map((token, i) => submit(distinctIds[i], token)));
report('20 bids to 20 RFQs', distinct, 201, 1000);
console.log(JSON.stringify({ phase: 'distinct-end', at: new Date().toISOString() }));

for (const id of extraAcceptIds) {
  for (let i = 0; i < artisans.length; i++) {
    const added = await submit(id, artisans[i]);
    if (added.status !== 201) throw new Error(`Setup accept: ${added.status} ${added.data?.code}`);
  }
}

const accepts = [];
for (const id of [sharedId, ...extraAcceptIds]) {
  const bids = await api(`/quote-requests/${id}/bids`, 'GET', buyer);
  if (bids.status !== 200 || bids.data.items.length !== 20)
    throw new Error(`Expected 20 bids for ${id}.`);
  const selections = bids.data.items.map((bid) => ({
    bidId: bid.id,
    seenVersion: bid.currentVersion,
  }));
  const accepted = await api(`/quote-requests/${id}/accept`, 'POST', buyer, { selections });
  if (accepted.data?.allotments?.length !== 20)
    throw new Error(`Accept did not create 20 allotments: ${accepted.status}`);
  accepts.push(accepted);
}
report('accept 20 bids, independent fixtures', accepts, 200, 2000);
