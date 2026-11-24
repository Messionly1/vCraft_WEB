/* global process, Buffer, document, innerHeight, PerformanceObserver, setTimeout */
// Page-load measurement for NFR-01.1, NFR-01.2, NFR-02.4, NFR-02.5, NFR-03.2 (TASK-MEDIA-06).
// Emulated mobile: 360 × 740 viewport, CPU slowed 4×, cache disabled, network throttled through CDP
// with one of the profiles below (PERF_NETWORK, default 4G = Lighthouse mobile).
// Each page is loaded 3 times; the median is reported.
//
// Default export receives a Playwright `page`; tools/perf/run.mjs launches Chromium and prints the JSON.
// Run against a production build (`npm run build -w apps/web` then `vite preview --port 4173`),
// with the API on :3000 and the seed data loaded. See docs/perf/media-06.md §1.
const BASE = process.env.PERF_BASE ?? 'http://localhost:4173';
const TRACE_CODE = process.env.PERF_TRACE_CODE ?? 'CS-N8NJE-7VC8D';
const SHOWROOM_SLUG = process.env.PERF_SHOWROOM_SLUG ?? 'xuong-quat-minh-tam';
const RUNS = 3;

// Throttling applied directly through CDP. Team standard for "4G" in NFR-01 (decided 22/11):
// Lighthouse mobile, RTT 150 ms, 1.6 Mbps (Lighthouse constants: 1.6 × 1024 Kbps down, 750 Kbps up).
export const NETWORKS = {
  '4g-lighthouse': { latency: 150, downKbps: 1.6 * 1024, upKbps: 750 },
  // Reference only: Chrome DevTools "Slow 4G" (formerly "Fast 3G"), Lighthouse devtools-mode values.
  'devtools-slow4g': { latency: 562.5, downKbps: 1.6 * 1024 * 0.9, upKbps: 750 * 0.9 },
};

// `main` must only appear once real data has rendered (not the page heading shown while loading).
const pages = [
  { name: 'SCR-02 artisan directory', path: '/showroom', main: 'a[href^="/showroom/"]' },
  { name: 'SCR-04 product list', path: '/san-pham', main: 'a[href^="/san-pham/"]' },
  { name: 'SCR-06 batch trace', path: `/lo/${TRACE_CODE}`, main: 'text=Nhật ký sản xuất' },
  { name: 'SCR-03 showroom', path: `/showroom/${SHOWROOM_SLUG}`, main: 'h1' },
  // Added 24/11: the RFQ board (Huy). Add SCR-01 home ('/', main 'a[href^="/showroom/"]') once #74 merges.
  { name: 'SCR-10 RFQ board', path: '/san-yeu-cau', main: 'a[href^="/san-yeu-cau/"]' },
];

const median = (values) => {
  const sorted = values.filter((v) => v != null).sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
};

export default async function run(page, networkName = process.env.PERF_NETWORK ?? '4g-lighthouse') {
  const network = NETWORKS[networkName];
  if (!network) throw new Error(`Unknown PERF_NETWORK: ${networkName}`);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: network.latency,
    downloadThroughput: (network.downKbps * 1000) / 8,
    uploadThroughput: (network.upKbps * 1000) / 8,
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.setViewportSize({ width: 360, height: 740 });

  const results = [];
  for (const target of pages) {
    const runs = [];
    let images = [];
    for (let i = 0; i < RUNS; i++) {
      images = [];
      const onResponse = async (response) => {
        if (response.request().resourceType() !== 'image') return;
        const url = response.url();
        if (url.startsWith('data:')) return;
        const body = await response.body().catch(() => Buffer.alloc(0));
        images.push({ url: url.replace(BASE, ''), bytes: body.length });
      };
      page.on('response', onResponse);
      await page.goto('about:blank');
      const start = Date.now();
      await page.goto(BASE + target.path, { waitUntil: 'commit' });
      await page.locator(target.main).first().waitFor({ state: 'visible', timeout: 20000 });
      const mainMs = Date.now() - start;
      let firstImageMs = null;
      try {
        await page.waitForFunction(
          () =>
            [...document.images].some(
              (img) =>
                img.complete &&
                img.naturalWidth > 0 &&
                img.getBoundingClientRect().top < innerHeight,
            ),
          null,
          { timeout: 15000 },
        );
        firstImageMs = Date.now() - start;
      } catch {
        // page without images in the first screen
      }
      await page.waitForTimeout(2500);
      const lcpMs = await page.evaluate(
        () =>
          new Promise((resolve) => {
            let last = null;
            new PerformanceObserver((list) => {
              const entries = list.getEntries();
              last = entries[entries.length - 1].startTime;
            }).observe({ type: 'largest-contentful-paint', buffered: true });
            setTimeout(() => resolve(last && Math.round(last)), 300);
          }),
      );
      page.off('response', onResponse);
      runs.push({ mainMs, firstImageMs, lcpMs });
    }
    const thumbs = images.filter((img) => img.url.includes('/thumb.webp'));
    results.push({
      page: target.name,
      mainMs: median(runs.map((r) => r.mainMs)),
      firstImageMs: median(runs.map((r) => r.firstImageMs)),
      lcpMs: median(runs.map((r) => r.lcpMs)),
      runs,
      firstScreenImages: {
        count: images.length,
        totalKB: Math.round(images.reduce((sum, img) => sum + img.bytes, 0) / 1024),
        avgThumbKB: thumbs.length
          ? +(thumbs.reduce((sum, img) => sum + img.bytes, 0) / thumbs.length / 1024).toFixed(1)
          : null,
        variants: images.reduce((acc, img) => {
          const key = img.url.match(/\/(thumb|medium|large)\.webp/)?.[1] ?? 'other';
          acc[key] = (acc[key] ?? 0) + 1;
          return acc;
        }, {}),
        originals: images.filter((img) => img.url.includes('/original')).length,
      },
    });
  }
  return results;
}
