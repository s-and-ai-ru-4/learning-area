import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

function startStaticServer(rootDir) {
  const server = http.createServer(async (req, res) => {
    try {
      const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(rootDir, safePath === '/' ? 'index.html' : safePath);
      const stat = await fs.stat(filePath);
      if (stat.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      const data = await fs.readFile(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    }
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function run() {
  const { server, baseUrl } = await startStaticServer(REPO_ROOT);
  const browser = await chromium.launch({ headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    const failedRequests = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().endsWith('favicon.ico')) {
        failedRequests.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto(`${baseUrl}/javascript/apis/fetching-data/fetch-start.html`, { waitUntil: 'networkidle' });

    // Phase 1: Baseline DOM & computed layout
    assert.equal(await page.title(), 'Fetch starting point');
    assert.equal(await page.locator('h1').textContent(), 'Fetch starting point');
    assert.equal(await page.locator('label[for="verse-choose"]').textContent(), 'Choose a verse');

    const select = page.locator('#verse-choose');
    const selectBox = await select.boundingBox();
    assert.ok(selectBox && selectBox.width > 0 && selectBox.height > 0, '#verse-choose must be visible');

    const baseline = await page.evaluate(() => {
      const sel = document.querySelector('#verse-choose');
      const options = Array.from(sel.options).map((o) => o.textContent.trim());
      const bodyStyle = getComputedStyle(document.body);
      const selectStyle = getComputedStyle(sel);
      const preText = document.querySelector('pre').textContent;
      return {
        options,
        initialValue: sel.value,
        bodyWidth: bodyStyle.width,
        selectWidth: selectStyle.width,
        preText,
      };
    });

    assert.deepEqual(baseline.options, ['Verse 1', 'Verse 2', 'Verse 3', 'Verse 4']);
    assert.equal(baseline.initialValue, 'Verse 1');
    assert.equal(baseline.bodyWidth, '500px');
    assert.equal(baseline.selectWidth, '350px');
    assert.equal(baseline.preText, '');
    console.log('phase 1 (baseline DOM & layout): ok');

    // Phase 2: Complete interaction observation (#verse-choose selection + verse assets reachable)
    await select.selectOption('Verse 3');
    assert.equal(await select.inputValue(), 'Verse 3');
    assert.equal(await page.locator('pre').textContent(), '');

    const verseStatuses = await page.evaluate(async () => {
      const files = ['verse1.txt', 'verse2.txt', 'verse3.txt', 'verse4.txt'];
      const results = [];
      for (const file of files) {
        const res = await fetch(file);
        results.push({ file, status: res.status, hasText: (await res.text()).length > 0 });
      }
      return results;
    });

    for (const item of verseStatuses) {
      assert.equal(item.status, 200, `${item.file} must return 200`);
      assert.equal(item.hasText, true, `${item.file} must be non-empty`);
    }

    assert.deepEqual(pageErrors, [], 'No page errors expected');
    assert.deepEqual(consoleErrors, [], 'No console errors expected');
    assert.deepEqual(failedRequests, [], 'No failed requests expected');
    console.log('phase 2 (interaction & walkthrough assets): ok');

    await context.close();
    console.log('PASS r18-t057');
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((err) => {
  console.error('FAIL r18-t057:', err);
  process.exit(1);
});
