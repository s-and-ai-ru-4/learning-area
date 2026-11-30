// R18-T044 regression test: deterministic DOM & layout parity across two fresh contexts on text-start.html
// Run from the repo root:  node tests/course/r18-t044.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PAGE_PATH = '/html/introduction-to-html/html-text-formatting/text-start.html';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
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

async function runInFreshContext(browser, base, label) {
  const context = await browser.newContext({
    viewport: { width: 1000, height: 800 },
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'UTC',
  });

  const externalRequests = [];
  const pageErrors = [];
  const consoleErrors = [];

  try {
    // Block any external network request so the test never depends on public APIs or CDNs
    await context.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith(base + '/')) return route.continue();
      externalRequests.push(url);
      return route.abort();
    });

    const page = await context.newPage();
    page.on('pageerror', (err) => {
      pageErrors.push(err);
      console.error(`${label} pageerror:`, err.message);
    });
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const url = msg.location().url || '';
      if (url.endsWith('/favicon.ico')) return;
      consoleErrors.push(msg.text());
    });

    await page.goto(base + PAGE_PATH, { waitUntil: 'load' });

    // Lock font/typography fixture deterministically for layout checks
    await page.addStyleTag({
      content: 'body { font-family: Arial, Helvetica, sans-serif; font-size: 16px; line-height: 24px; margin: 8px; }',
    });
    await page.evaluate(() => document.fonts.ready);

    const snapshot = await page.evaluate(() => {
      const body = document.body;
      const box = body.getBoundingClientRect();
      const style = getComputedStyle(body);
      return {
        lang: document.documentElement.lang,
        title: document.title,
        bodyChildCount: body.childElementCount,
        imageCount: document.images.length,
        scriptCount: document.scripts.length,
        text: body.textContent.replace(/\s+/g, ' ').trim(),
        fontSize: style.fontSize,
        lineHeight: style.lineHeight,
        width: box.width,
        height: box.height,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });

    assert.equal(pageErrors.length, 0, `${label}: unexpected pageerror`);
    assert.deepEqual(consoleErrors, [], `${label}: unexpected console errors`);
    assert.deepEqual(externalRequests, [], `${label}: unexpected external requests`);
    assert.equal(snapshot.lang, 'en-US', `${label}: html lang`);
    assert.equal(snapshot.title, 'Quick hummus recipe', `${label}: title`);
    assert.equal(snapshot.bodyChildCount, 0, `${label}: starter page keeps plain text body`);
    assert.equal(snapshot.imageCount, 0, `${label}: no external images`);
    assert.equal(snapshot.scriptCount, 0, `${label}: no scripts`);
    for (const heading of ['Quick hummus recipe', 'Ingredients', 'Instructions', 'Storage']) {
      assert.ok(snapshot.text.includes(heading), `${label}: text includes "${heading}"`);
    }
    assert.equal(snapshot.fontSize, '16px', `${label}: locked fontSize`);
    assert.equal(snapshot.lineHeight, '24px', `${label}: locked lineHeight`);
    assert.ok(snapshot.width > 0 && snapshot.height > 0, `${label}: non-zero body box`);
    assert.ok(snapshot.overflow <= 0, `${label}: no horizontal overflow`);

    return snapshot;
  } finally {
    await context.close();
  }
}

let browser;
let server;
try {
  server = await startServer();
  const base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();

  const ctx1 = await runInFreshContext(browser, base, 'context 1');
  console.log('context 1 (locked fixtures): ok');

  const ctx2 = await runInFreshContext(browser, base, 'context 2');
  assert.deepEqual(ctx1, ctx2, 'two fresh browser contexts must produce identical DOM & layout state');
  console.log('context 2 (fresh context parity): ok');

  console.log('PASS r18-t044');
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server?.close();
}
