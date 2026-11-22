/* global fetch, performance, console, process */
// NFR-01.3 read operations of SHOW / PROD / BATCH / QR: 20 parallel requests per operation, p50 / p95 / max.
// Needs the API on :3000 with seed data and the auth API (#10). Run: node tools/perf/api-reads.mjs
const B = process.env.PERF_API ?? 'http://localhost:3000/api/v1';
const login = await (
  await fetch(B + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'artisan01@demo.vcraft.vn', password: 'ChangSonDemo3306!' }),
  })
).json();
const H = { Authorization: 'Bearer ' + login.accessToken };
const pid = (await (await fetch(B + '/products?pageSize=1')).json()).items[0].id;
const bid = (await (await fetch(B + '/me/batches?pageSize=1', { headers: H })).json()).items[0].id;
const ops = [
  ['listShowrooms', '/showrooms'],
  ['getShowroom', '/showrooms/xuong-quat-minh-tam'],
  ['listProducts', '/products'],
  ['searchProducts', '/products?q=quat%20lua&sort=newest'],
  ['getProduct', '/products/' + pid],
  ['getBatchTrace', '/trace/CS-N8NJE-7VC8D'],
  ['getMyShowroom', '/me/showroom', H],
  ['listMyProducts', '/me/products', H],
  ['listMyBatches', '/me/batches', H],
  ['getMyBatch', '/me/batches/' + bid, H],
  ['listCategories', '/categories'],
];
const rows = [];
for (const [name, path, headers] of ops) {
  await fetch(B + path, { headers }); // warm
  const times = await Promise.all(
    Array.from({ length: 20 }, async () => {
      const t = performance.now();
      const r = await fetch(B + path, { headers });
      await r.arrayBuffer();
      return [performance.now() - t, r.status];
    }),
  );
  const ms = times.map((x) => x[0]).sort((a, b) => a - b);
  rows.push(
    `${name.padEnd(15)} status ${[...new Set(times.map((x) => x[1]))]} p50 ${ms[9].toFixed(0)}ms p95 ${ms[18].toFixed(0)}ms max ${ms[19].toFixed(0)}ms`,
  );
}
console.log(rows.join('\n'));
