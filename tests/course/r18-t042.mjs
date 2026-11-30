// R18-T042 regression test: image error fallback + recovery on responsive.html
// Run from the repo root:  node tests/course/r18-t042.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PAGE_PATH = '/html/multimedia-and-embedding/responsive-images/responsive.html';
const FAILING_IMAGES = /\/elva-(fairy-)?800w\.jpg$/; // the two fixtures we break on purpose
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.json': 'application/json',
};

function startServer() {
  const server = http.createServer(async (req, res) => {
    try {
      const { pathname } = new URL(req.url, 'http://127.0.0.1');
      const filePath = path.join(ROOT, decodeURIComponent(pathname));
      if (!filePath.startsWith(ROOT + path.sep)) {
        res.writeHead(403).end('Forbidden');
        return;
      }
      const data = await fs.readFile(filePath);
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404).end('Not found');
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

// Reads the state of every image in <main> and of the fallback that follows it.
function readImages(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('main img')].map((img) => {
      const fb = (img.closest('picture') || img).nextElementSibling;
      const box = img.getBoundingClientRect();
      const fbBox = fb.getBoundingClientRect();
      return {
        file: (img.currentSrc || img.src).split('/').pop(),
        alt: img.alt,
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        display: getComputedStyle(img).display,
        width: box.width,
        height: box.height,
        fallbackIsFallback: fb.classList.contains('img-fallback'),
        fallbackText: fb.textContent.trim(),
        fallbackDisplay: getComputedStyle(fb).display,
        fallbackHeight: fbBox.height,
      };
    })
  );
}

let browser;
let server;
try {
  server = await startServer();
  const base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1000, height: 800 } });
  const page = await context.newPage();

  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', (err) => {
    pageErrors.push(err);
    console.error('pageerror:', err.message);
  });
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const url = msg.location().url || '';
    // Only ignore the failures we cause on purpose (and Chromium's automatic favicon request)
    if (FAILING_IMAGES.test(url) || url.endsWith('/favicon.ico')) return;
    consoleErrors.push(msg.text());
  });
  const assertClean = (phase) => {
    assert.equal(pageErrors.length, 0, `${phase}: uncaught page error: ${pageErrors[0]?.message}`);
    assert.deepEqual(consoleErrors, [], `${phase}: unexpected console errors`);
  };

  // ---- Phase 1: valid baseline load ----
  await page.goto(base + PAGE_PATH, { waitUntil: 'load' });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));

  let images = await readImages(page);
  assert.equal(images.length, 2, 'expected 2 <img> elements in <main>');
  for (const img of images) {
    assert.equal(img.complete, true, `${img.file}: complete`);
    assert.ok(img.naturalWidth > 0, `${img.file}: naturalWidth > 0`);
    assert.equal(img.display, 'block', `${img.file}: display block`);
    assert.ok(img.width > 0 && img.height > 0, `${img.file}: non-zero bounding box`);
    assert.equal(img.fallbackIsFallback, true, `${img.file}: fallback element exists`);
    assert.equal(img.fallbackDisplay, 'none', `${img.file}: fallback hidden on valid load`);
  }
  assert.equal(await page.locator('.img-fallback:visible').count(), 0, 'no fallback visible');

  const link = page.locator('a[href="https://www.flickr.com/photos/miwok/17086751527/"]');
  assert.equal(await link.count(), 1, 'Miwok link present');
  assert.equal((await link.textContent()).trim(), 'Miwok');
  assert.ok(await link.isVisible(), 'Miwok link visible');

  const headerBg = await page.$eval('header', (h) => getComputedStyle(h).backgroundColor);
  assert.notEqual(headerBg, 'rgba(0, 0, 0, 0)', 'header has a fallback background-color');
  assertClean('phase 1');
  console.log('phase 1 (valid baseline): ok');

  // ---- Phase 2: failed asset ----
  const failHandler = (route) => route.fulfill({ status: 404, contentType: 'text/plain', body: 'missing' });
  await context.route(FAILING_IMAGES, failHandler);
  await page.goto(base + PAGE_PATH, { waitUntil: 'load' });
  await page.waitForSelector('.img-fallback:not([hidden])', { state: 'visible' });
  await page.waitForFunction(() => document.querySelectorAll('.img-fallback:not([hidden])').length === 2);

  images = await readImages(page);
  for (const img of images) {
    assert.equal(img.naturalWidth, 0, `${img.file}: broken image has naturalWidth 0`);
    assert.ok(img.fallbackText.length > 0, `${img.file}: fallback has text`);
    assert.ok(img.fallbackText.includes(img.alt), `${img.file}: fallback mentions alt text`);
    assert.notEqual(img.fallbackDisplay, 'none', `${img.file}: fallback displayed`);
    assert.ok(img.fallbackHeight > 0, `${img.file}: fallback has height`);
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  assert.ok(overflow <= 0, 'failed state does not cause horizontal overflow');
  assertClean('phase 2');
  console.log('phase 2 (failed asset): ok');

  // ---- Phase 3: recovery ----
  await context.unroute(FAILING_IMAGES, failHandler);
  const retryButtons = page.locator('.img-fallback button');
  for (let i = 0; i < (await retryButtons.count()); i++) {
    await retryButtons.nth(i).click();
  }
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll('main img')].every((i) => i.complete && i.naturalWidth > 0) &&
      document.querySelectorAll('.img-fallback:not([hidden])').length === 0
  );

  images = await readImages(page);
  for (const img of images) {
    assert.ok(img.naturalWidth > 0, `${img.file}: naturalWidth > 0 after recovery`);
    assert.equal(img.display, 'block', `${img.file}: displayed again`);
    assert.equal(img.fallbackDisplay, 'none', `${img.file}: fallback cleared`);
  }
  assertClean('phase 3');
  console.log('phase 3 (recovery): ok');

  console.log('PASS r18-t042');
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server?.close();
}
