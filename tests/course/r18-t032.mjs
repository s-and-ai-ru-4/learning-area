// R18-T032 regression test: Protect the layout at two widths (360x800 and 1280x800)
// Page: html/introduction-to-html/getting-started/index.html
// Run from repo root: node tests/course/r18-t032.mjs

import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const EVIDENCE_DIR = path.join(REPO_ROOT, 'work', 'R18-T032');
const TARGET_PATH = '/html/introduction-to-html/getting-started/index.html';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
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

async function inspectLayoutAtViewport(page, expectedViewport) {
  return await page.evaluate((expected) => {
    const docEl = document.documentElement;
    const body = document.body;
    const winWidth = window.innerWidth;
    const winHeight = window.innerHeight;

    const htmlScrollWidth = docEl.scrollWidth;
    const htmlClientWidth = docEl.clientWidth;
    const bodyScrollWidth = body.scrollWidth;
    const bodyClientWidth = body.clientWidth;

    // Viewport meta check
    const viewportMeta = document.querySelector('meta[name="viewport"]');
    const viewportMetaContent = viewportMeta ? viewportMeta.getAttribute('content') : null;

    // Main rendered content region check (the <p> element)
    const paragraphs = Array.from(document.querySelectorAll('body > p'));
    const allBodyChildren = Array.from(body.children).map((el) => ({
      tagName: el.tagName,
      id: el.id || null,
      className: el.className || null,
      text: el.textContent.trim(),
    }));

    const mainP = paragraphs[0] || null;
    let mainMetrics = null;
    if (mainP) {
      const rect = mainP.getBoundingClientRect();
      const style = getComputedStyle(mainP);
      mainMetrics = {
        text: mainP.textContent.trim(),
        rect: {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom,
        },
        display: style.display,
        visibility: style.visibility,
        overflow: style.overflow,
        boxSizing: style.boxSizing,
      };
    }

    // Check for any unintentional horizontal scroll containers
    const scrollContainers = [];
    for (const el of document.querySelectorAll('*')) {
      const style = getComputedStyle(el);
      const hasHorizontalScroll = el.scrollWidth > el.clientWidth &&
        (style.overflowX === 'auto' || style.overflowX === 'scroll');
      if (hasHorizontalScroll) {
        scrollContainers.push({
          tagName: el.tagName,
          id: el.id || null,
          ariaLabel: el.getAttribute('aria-label') || null,
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        });
      }
    }

    return {
      window: { width: winWidth, height: winHeight },
      viewportMetaContent,
      html: { scrollWidth: htmlScrollWidth, clientWidth: htmlClientWidth },
      body: { scrollWidth: bodyScrollWidth, clientWidth: bodyClientWidth },
      paragraphsCount: paragraphs.length,
      allBodyChildren,
      mainMetrics,
      scrollContainers,
      hasHorizontalOverflow: htmlScrollWidth > winWidth || bodyScrollWidth > winWidth,
    };
  }, expectedViewport);
}

function assertLayoutIntegrity(metrics, expectedViewport, label) {
  assert.equal(metrics.window.width, expectedViewport.width, `${label}: window width matches expected`);
  assert.equal(metrics.window.height, expectedViewport.height, `${label}: window height matches expected`);
  assert.match(
    metrics.viewportMetaContent || '',
    /width=device-width/,
    `${label}: viewport meta must declare width=device-width`
  );

  // Assert no unintended horizontal overflow
  assert.equal(metrics.hasHorizontalOverflow, false, `${label}: page must not have horizontal overflow`);
  assert.ok(
    metrics.html.scrollWidth <= expectedViewport.width,
    `${label}: html.scrollWidth (${metrics.html.scrollWidth}) must be <= viewport width (${expectedViewport.width})`
  );
  assert.ok(
    metrics.body.scrollWidth <= expectedViewport.width,
    `${label}: body.scrollWidth (${metrics.body.scrollWidth}) must be <= viewport width (${expectedViewport.width})`
  );

  // Assert main rendered content region exists and is usable
  assert.equal(metrics.paragraphsCount, 1, `${label}: exactly 1 paragraph in main content region`);
  assert.ok(metrics.mainMetrics, `${label}: main paragraph metrics exist`);
  assert.equal(metrics.mainMetrics.text, 'This is my page', `${label}: main paragraph text preserved`);
  assert.ok(metrics.mainMetrics.rect.width > 0, `${label}: main paragraph width must be > 0`);
  assert.ok(metrics.mainMetrics.rect.height > 0, `${label}: main paragraph height must be > 0`);

  // Assert controls/content are not clipped horizontally
  assert.ok(metrics.mainMetrics.rect.left >= 0, `${label}: main paragraph left >= 0`);
  assert.ok(
    metrics.mainMetrics.rect.right <= expectedViewport.width,
    `${label}: main paragraph right (${metrics.mainMetrics.rect.right}) <= viewport width (${expectedViewport.width})`
  );
  assert.notEqual(metrics.mainMetrics.display, 'none', `${label}: main paragraph must be displayed`);
  assert.notEqual(metrics.mainMetrics.visibility, 'hidden', `${label}: main paragraph must be visible`);

  // Content order and demo structure
  assert.equal(metrics.allBodyChildren.length, 1, `${label}: body contains only the main demo paragraph`);
  assert.equal(metrics.allBodyChildren[0].tagName, 'P', `${label}: first body child is <p>`);

  // Scroll containers check: any horizontal scroll region must be intentional and labeled
  for (const sc of metrics.scrollContainers) {
    assert.ok(
      sc.ariaLabel,
      `${label}: any scrollable demonstration region must be intentionally labeled with an aria-label`
    );
  }
}

async function run() {
  await fs.mkdir(EVIDENCE_DIR, { recursive: true });
  const { server, baseUrl } = await startStaticServer(REPO_ROOT);
  const browser = await chromium.launch({ headless: true });

  const results = {
    task: 'R18-T032',
    result: 'FAIL',
    timestamp: new Date().toISOString(),
    node: process.version,
    playwright: '1.65.1',
    chromium: browser.version(),
    page: TARGET_PATH,
    viewportsTested: [],
    unexpectedPageErrors: [],
  };

  try {
    // Phase 1: Test at mobile viewport (360x800)
    const mobileViewport = { width: 360, height: 800 };
    {
      const context = await browser.newContext({
        viewport: mobileViewport,
        locale: 'en-US',
        timezoneId: 'UTC',
      });
      const pageErrors = [];
      const consoleErrors = [];
      const externalRequests = [];

      context.on('page', (p) => {
        p.on('pageerror', (err) => pageErrors.push(err.message));
        p.on('console', (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
      });

      await context.route('**/*', (route) => {
        if (new URL(route.request().url()).origin === baseUrl) {
          return route.continue();
        }
        externalRequests.push(route.request().url());
        return route.abort();
      });

      const page = await context.newPage();
      await page.goto(`${baseUrl}${TARGET_PATH}`, { waitUntil: 'networkidle' });

      const mobileMetrics = await inspectLayoutAtViewport(page, mobileViewport);
      assertLayoutIntegrity(mobileMetrics, mobileViewport, '360x800');

      assert.deepEqual(pageErrors, [], 'No page errors expected at 360x800');
      assert.deepEqual(consoleErrors, [], 'No console errors expected at 360x800');
      assert.deepEqual(externalRequests, [], 'No external requests expected at 360x800');

      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'screenshot-360.png'), fullPage: true });
      results.viewportsTested.push({
        viewport: mobileViewport,
        metrics: mobileMetrics,
        status: 'PASS',
      });

      await context.close();
      console.log('phase 1 (360x800 layout & overflow check): ok');
    }

    // Phase 2: Test at desktop viewport (1280x800)
    const desktopViewport = { width: 1280, height: 800 };
    {
      const context = await browser.newContext({
        viewport: desktopViewport,
        locale: 'en-US',
        timezoneId: 'UTC',
      });
      const pageErrors = [];
      const consoleErrors = [];
      const externalRequests = [];

      context.on('page', (p) => {
        p.on('pageerror', (err) => pageErrors.push(err.message));
        p.on('console', (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
      });

      await context.route('**/*', (route) => {
        if (new URL(route.request().url()).origin === baseUrl) {
          return route.continue();
        }
        externalRequests.push(route.request().url());
        return route.abort();
      });

      const page = await context.newPage();
      await page.goto(`${baseUrl}${TARGET_PATH}`, { waitUntil: 'networkidle' });

      const desktopMetrics = await inspectLayoutAtViewport(page, desktopViewport);
      assertLayoutIntegrity(desktopMetrics, desktopViewport, '1280x800');

      assert.deepEqual(pageErrors, [], 'No page errors expected at 1280x800');
      assert.deepEqual(consoleErrors, [], 'No console errors expected at 1280x800');
      assert.deepEqual(externalRequests, [], 'No external requests expected at 1280x800');

      // Verify content consistency between 360 and 1280
      const mobileMetrics = results.viewportsTested[0].metrics;
      assert.equal(
        mobileMetrics.mainMetrics.text,
        desktopMetrics.mainMetrics.text,
        'Main content text must be identical between 360px and 1280px'
      );
      assert.equal(
        mobileMetrics.allBodyChildren.length,
        desktopMetrics.allBodyChildren.length,
        'DOM structure must be consistent across viewports'
      );

      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'screenshot-1280.png'), fullPage: true });
      results.viewportsTested.push({
        viewport: desktopViewport,
        metrics: desktopMetrics,
        status: 'PASS',
      });

      await context.close();
      console.log('phase 2 (1280x800 layout & overflow check): ok');
    }

    // Phase 3: Deliberate layout mutation failure check (prove overflow is strictly caught)
    {
      const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
      const page = await context.newPage();
      await page.goto(`${baseUrl}${TARGET_PATH}`, { waitUntil: 'networkidle' });

      // Inject unconstrained wide element that forces horizontal overflow
      await page.evaluate(() => {
        const overflowDiv = document.createElement('div');
        overflowDiv.id = 'deliberate-overflow-test';
        overflowDiv.style.width = '600px';
        overflowDiv.style.height = '20px';
        overflowDiv.textContent = 'Forced horizontal overflow';
        document.body.appendChild(overflowDiv);
      });

      const mutatedMetrics = await inspectLayoutAtViewport(page, { width: 360, height: 800 });
      let caughtExpectedOverflow = false;
      try {
        assertLayoutIntegrity(mutatedMetrics, { width: 360, height: 800 }, 'mutated-check');
      } catch (err) {
        caughtExpectedOverflow = /horizontal overflow|scrollWidth/.test(err.message);
      }

      assert.equal(
        caughtExpectedOverflow,
        true,
        'Deliberate overflow mutation must fail assertLayoutIntegrity'
      );

      await context.close();
      console.log('phase 3 (deliberate overflow mutation caught): ok');
    }

    // Phase 4: Forced failure check via environment variable COURSE_FORCE_FAILURE
    if (process.env.COURSE_FORCE_FAILURE === '1') {
      assert.fail('Intentional assertion failure for COURSE_FORCE_FAILURE test');
    }

    results.result = 'PASS';
    await fs.writeFile(
      path.join(EVIDENCE_DIR, 'results.json'),
      JSON.stringify(results, null, 2) + '\n',
      'utf-8'
    );

    console.log('PASS r18-t032');
  } catch (err) {
    results.result = 'FAIL';
    results.error = err.message;
    await fs.writeFile(
      path.join(EVIDENCE_DIR, 'results.json'),
      JSON.stringify(results, null, 2) + '\n',
      'utf-8'
    ).catch(() => {});
    throw err;
  } finally {
    await browser?.close();
    await new Promise((resolve) => server?.close(resolve));
  }
}

run().catch((err) => {
  console.error('FAIL r18-t032:', err);
  process.exit(1);
});
