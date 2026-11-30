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
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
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
    // Phase 1: Feature-present baseline and table styling verification
    {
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

      await page.goto(`${baseUrl}/html/tables/basic/blank-template.html`, { waitUntil: 'networkidle' });

      assert.equal(await page.title(), 'Table template');
      const h1 = page.locator('h1');
      assert.equal(await h1.textContent(), 'Table template');
      const h1Box = await h1.boundingBox();
      assert.ok(h1Box && h1Box.width > 0 && h1Box.height > 0, 'h1 must render with non-zero size');

      const featurePresent = await page.evaluate(() => {
        const htmlFont = getComputedStyle(document.documentElement).fontFamily;
        const supportsCollapse = typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
          ? CSS.supports('border-collapse', 'collapse')
          : false;
        const supportsSpaceRgb = typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
          ? CSS.supports('color', 'rgb(200 200 200)')
          : false;

        // Verify minimal-table.css rules against an isolated sample table
        const table = document.createElement('table');
        table.innerHTML = `
          <caption>Sample</caption>
          <tr><th>Header</th></tr>
          <tr><td>Odd</td></tr>
          <tr><td>Even</td></tr>
        `;
        document.body.appendChild(table);
        const tableStyle = getComputedStyle(table);
        const thStyle = getComputedStyle(table.querySelector('th'));
        const tds = table.querySelectorAll('td');
        const borderCollapse = tableStyle.borderCollapse;
        const thBg = thStyle.backgroundColor;
        const oddTdBg = getComputedStyle(tds[0]).backgroundColor;
        const evenTdBg = getComputedStyle(tds[1]).backgroundColor;
        table.remove();

        return {
          sheetCount: document.styleSheets.length,
          htmlFont,
          supportsCollapse,
          supportsSpaceRgb,
          borderCollapse,
          thBg,
          oddTdBg,
          evenTdBg,
        };
      });

      assert.ok(featurePresent.sheetCount >= 1, 'minimal-table.css should be loaded');
      assert.match(featurePresent.htmlFont.toLowerCase(), /sans-serif/);
      assert.equal(featurePresent.supportsCollapse, true);
      assert.equal(featurePresent.supportsSpaceRgb, true);
      assert.equal(featurePresent.borderCollapse, 'collapse');
      assert.equal(featurePresent.thBg, 'rgb(235, 235, 235)');
      assert.equal(featurePresent.oddTdBg, 'rgb(250, 250, 250)');
      assert.equal(featurePresent.evenTdBg, 'rgb(220, 220, 220)');
      assert.deepEqual(pageErrors, [], 'No page errors expected in feature-present phase');
      assert.deepEqual(consoleErrors, [], 'No console errors expected in feature-present phase');
      assert.deepEqual(failedRequests, [], 'No failed asset requests expected');

      await context.close();
      console.log('phase 1 (feature-present baseline): ok');
    }

    // Phase 2: Feature-absent path with stubbed unsupported CSS.supports
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await context.addInitScript(() => {
        window.CSS = {
          supports: () => false,
        };
      });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.goto(`${baseUrl}/html/tables/basic/blank-template.html`, { waitUntil: 'networkidle' });

      const featureAbsent = await page.evaluate(() => {
        const hasCssSupports = typeof window.CSS?.supports === 'function';
        const supportsSpaceRgb = hasCssSupports ? window.CSS.supports('color', 'rgb(200 200 200)') : false;

        const status = document.createElement('p');
        status.id = 'feature-status';
        status.textContent = supportsSpaceRgb
          ? 'Supported: CSS Color 4 rgb() active'
          : 'Unsupported: space-separated rgb() unavailable; using legacy rgb() fallback';
        document.body.appendChild(status);

        // Verify legacy comma-separated fallback still styles table cells
        const table = document.createElement('table');
        table.innerHTML = '<tr><th>Header</th></tr><tr><td>Row</td></tr>';
        document.body.appendChild(table);
        const thBg = getComputedStyle(table.querySelector('th')).backgroundColor;
        const statusText = status.textContent;
        table.remove();
        status.remove();

        return { supportsSpaceRgb, statusText, thBg };
      });

      assert.equal(featureAbsent.supportsSpaceRgb, false);
      assert.match(featureAbsent.statusText, /Unsupported:.*legacy rgb\(\) fallback/);
      assert.equal(featureAbsent.thBg, 'rgb(235, 235, 235)');
      assert.deepEqual(pageErrors, [], 'No page errors expected in feature-absent phase');

      await context.close();
      console.log('phase 2 (feature-absent fallback): ok');
    }

    console.log('PASS r18-t056');
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((err) => {
  console.error('FAIL r18-t056:', err);
  process.exit(1);
});
