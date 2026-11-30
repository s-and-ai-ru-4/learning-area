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

async function assertSkeletonGridLayout(page) {
  const metrics = await page.evaluate(() => {
    const container = document.querySelector('.container');
    const rows = document.querySelectorAll('.container > .row');
    const row1Cols = Array.from(rows[0]?.children || []).map((el) => ({
      text: el.textContent.trim(),
      rect: el.getBoundingClientRect().toJSON(),
      float: getComputedStyle(el).float,
    }));
    const row2Cols = Array.from(rows[1]?.children || []).map((el) => ({
      text: el.textContent.trim(),
      rect: el.getBoundingClientRect().toJSON(),
      float: getComputedStyle(el).float,
    }));
    return {
      containerMaxWidth: getComputedStyle(container).maxWidth,
      rowCount: rows.length,
      row1Cols,
      row2Cols,
    };
  });

  assert.equal(metrics.containerMaxWidth, '960px');
  assert.equal(metrics.rowCount, 2);
  assert.equal(metrics.row1Cols.length, 12);
  assert.equal(metrics.row2Cols.length, 4);

  const row1Top = metrics.row1Cols[0].rect.y;
  for (let i = 0; i < metrics.row1Cols.length; i++) {
    const col = metrics.row1Cols[i];
    assert.equal(col.float, 'left', `Row 1 column ${col.text} must float left`);
    assert.ok(Math.abs(col.rect.y - row1Top) < 2, `Row 1 column ${col.text} must stay on the same horizontal row`);
    if (i > 0) {
      assert.ok(col.rect.x > metrics.row1Cols[i - 1].rect.x, `Row 1 column ${col.text} must be to the right of previous`);
    }
  }

  const row2Top = metrics.row2Cols[0].rect.y;
  assert.ok(row2Top > row1Top, 'Row 2 must render below Row 1');
  for (const col of metrics.row2Cols) {
    assert.equal(col.float, 'left', `Row 2 column ${col.text} must float left`);
    assert.ok(Math.abs(col.rect.y - row2Top) < 2, `Row 2 column ${col.text} must stay on Row 2`);
  }

  // Row 2 proportions: .one (13), .six (14), .three (15), .two (16)
  const [c13, c14, c15, c16] = metrics.row2Cols;
  assert.ok(c14.rect.width > c15.rect.width, '.six.columns must be wider than .three.columns');
  assert.ok(c15.rect.width > c16.rect.width, '.three.columns must be wider than .two.columns');
  assert.ok(c16.rect.width > c13.rect.width, '.two.columns must be wider than .one.column');
}

async function run() {
  const { server, baseUrl } = await startStaticServer(REPO_ROOT);
  const browser = await chromium.launch({ headless: true });

  try {
    // Phase 1: Correct application passes
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      const pageErrors = [];
      const consoleErrors = [];

      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });

      await page.goto(`${baseUrl}/css/css-layout/legacy/html-skeleton-finished.html`, { waitUntil: 'networkidle' });
      await assertSkeletonGridLayout(page);

      assert.deepEqual(pageErrors, [], 'No page errors expected');
      assert.deepEqual(consoleErrors, [], 'No console errors expected');
      await context.close();
      console.log('phase 1 (correct skeleton grid): ok');
    }

    // Phase 2: Temporary fixture mutation (break .column/.columns float rule) must fail for the intended reason
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.goto(`${baseUrl}/css/css-layout/legacy/html-skeleton-finished.html`, { waitUntil: 'networkidle' });
      await page.addStyleTag({
        content: '.column, .columns { float: none !important; width: 100% !important; }',
      });

      let mutationFailedAsExpected = false;
      try {
        await assertSkeletonGridLayout(page);
      } catch (err) {
        mutationFailedAsExpected = /must float left|same horizontal row/.test(err.message);
      }

      assert.equal(
        mutationFailedAsExpected,
        true,
        'Deliberate grid-float mutation must fail assertSkeletonGridLayout for the intended layout reason',
      );
      assert.deepEqual(pageErrors, [], 'No unexpected page errors during mutation check');
      await context.close();
      console.log('phase 2 (deliberate temporary fixture mutation caught): ok');
    }

    console.log('PASS r18-t060');
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((err) => {
  console.error('FAIL r18-t060:', err);
  process.exit(1);
});
