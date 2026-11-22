/* global console, process */
// Runner for page-load.mjs (TASK-MEDIA-06). Playwright is not a project dependency; install it on the fly:
//   npm i --no-save playwright-core@1.49.1 && npx playwright-core@1.49.1 install chromium
//   node tools/perf/run.mjs > 4g.json   (PERF_NETWORK=devtools-slow4g for the reference profile)
// PERF_CHROMIUM may point to an existing Chromium executable instead of the downloaded one.
import { chromium } from 'playwright-core';
import measure from './page-load.mjs';

const browser = await chromium.launch({ executablePath: process.env.PERF_CHROMIUM || undefined });
try {
  const page = await browser.newPage();
  console.log(JSON.stringify(await measure(page), null, 2));
} finally {
  await browser.close();
}
