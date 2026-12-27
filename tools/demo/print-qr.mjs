/* global fetch, console, process */
// Print sheet for the K2 batch QR (demo script 07 §K2, TASK-BATCH-02).
// The QR URL comes from PUBLIC_BASE_URL on the API. With the fixed gate address (README, "Cổng cố
// định") pass it as --public; without a gate, a new quick-tunnel URL means a new print.
//
//   node tools/demo/print-qr.mjs https://<name>.trycloudflare.com [--out qr-k2.html]
//        [--public https://messionly1.github.io/vcraft]
//        [--email quat-chang-son@demo.vcraft.vn] [--password <demo password>]
//
// Logs in as the K2 artisan, picks the 9-milestone batch, checks that its publicUrl uses the
// public address (--public, or the base URL), and writes an HTML page. Open it in a browser and print at 100 % (Actual size).
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import QRCode from 'qrcode';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : fallback;
};
const baseArg = args.find(
  (arg, index) => /^https?:\/\//.test(arg) && args[index - 1] !== '--public',
);
if (!baseArg) {
  console.error(
    'Usage: node tools/demo/print-qr.mjs <base-url> [--public <gate-url>] [--out file.html]',
  );
  process.exit(1);
}
const base = baseArg.replace(/\/+$/, '');
const publicBase = option('public', base).replace(/\/+$/, '');
const out = resolve(option('out', 'qr-k2.html'));
const email = option('email', 'quat-chang-son@demo.vcraft.vn');
const password = option('password', process.env.DEMO_PASSWORD ?? 'ChangSonDemo3306!');

async function api(path, init = {}) {
  const response = await fetch(`${base}/api/v1${path}`, init);
  const body = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      `${init.method ?? 'GET'} ${path}: ${response.status} ${body.code ?? ''} ${body.message ?? ''}`,
    );
  return body;
}

const { accessToken } = await api('/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
const auth = { headers: { Authorization: `Bearer ${accessToken}` } };
const { items } = await api('/me/batches', auth); // first page (20 rows) is enough for the K2 artisan
const summary = [...items].sort((a, b) => b.milestoneCount - a.milestoneCount)[0];
if (!summary) throw new Error(`No batch for ${email}`);
const batch = await api(`/me/batches/${summary.id}`, auth);

if (!batch.publicUrl.startsWith(`${publicBase}/`)) {
  console.error(
    `publicUrl is ${batch.publicUrl}, not under ${publicBase}.\n` +
      'Set PUBLIC_BASE_URL to that address and WEB_ORIGIN to the tunnel URL on the API, restart it, then run again.',
  );
  process.exit(1);
}

// Same options as the in-app download (apps/web/src/features/batch/BatchQr.tsx).
const png = await QRCode.toDataURL(batch.publicUrl, {
  width: 1100,
  margin: 4,
  errorCorrectionLevel: 'H',
});
const escape = (text) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cell = (mm) =>
  `<figure><img src="${png}" style="width:${mm}mm;height:${mm}mm" alt=""><figcaption>${batch.code}<br>${mm / 10} × ${mm / 10} cm</figcaption></figure>`;
const printedAt = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

await writeFile(
  out,
  `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>QR K2 ${batch.code}</title>
<style>@page{size:A4;margin:15mm}body{font:11pt system-ui,sans-serif;margin:0}
.row{display:flex;gap:12mm;flex-wrap:wrap;align-items:flex-end;margin-top:6mm}
figure{margin:0;text-align:center}figcaption{font:8pt monospace}img{display:block;image-rendering:pixelated}
.ruler{margin-top:10mm;width:100mm;border-top:1px solid #000}</style></head><body>
<h3>vCraft K2 · lô ${batch.code} (${summary.milestoneCount} mốc)</h3>
<p>${escape(batch.publicUrl)}<br>Tạo lúc ${printedAt}. ${
    publicBase === base
      ? 'Link quick tunnel đổi thì phải in lại.'
      : 'Link cố định; chỉ in lại khi seed trên DB trống (mã lô đổi).'
  }</p>
<p>In 100 % (Actual size, không "Fit to page"). Vạch dưới cùng phải dài đúng 100 mm. Cạnh 2 cm tính cả viền trắng.</p>
<div class="row">${cell(20)}${cell(20)}${cell(20)}${cell(25)}${cell(30)}</div>
<div class="ruler"></div><small>100 mm</small>
</body></html>
`,
);
console.log(`${batch.code} (${summary.milestoneCount} milestones) -> ${batch.publicUrl}`);
console.log(`Wrote ${out}`);
