// R18-T029 regression test: Respect motion and focus preferences
// Page: javascript/oojs/json/heroes.html
// Anchors: the main rendered content region, skip-link
// Run from repo root: node tests/course/r18-t029.mjs

import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const EVIDENCE_DIR = path.join(REPO_ROOT, 'work', 'R18-T029');
const TARGET_PATH = '/javascript/oojs/json/heroes.html';

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 360, height: 800 },
];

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
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Content-Length': stat.size,
      });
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

async function verifyViewport(browser, baseUrl, viewport, reducedMotion) {
  const tag = `${viewport.name}-${viewport.width}x${viewport.height}-${reducedMotion}`;
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    reducedMotion,
    locale: 'en-US',
    timezoneId: 'UTC',
  });
  const pageErrors = [];
  const consoleErrors = [];

  context.on('page', (p) => {
    p.on('pageerror', (err) => pageErrors.push(err.message));
    p.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignore external font network aborts if any
        if (text.includes('fonts.googleapis.com') || text.includes('favicon')) return;
        consoleErrors.push(text);
      }
    });
  });

  // Intercept external font requests gracefully for deterministic offline tests
  await context.route('**/*', (route) => {
    const reqUrl = route.request().url();
    if (new URL(reqUrl).origin === baseUrl) {
      return route.continue();
    }
    if (reqUrl.includes('fonts.googleapis.com') || reqUrl.includes('fonts.gstatic.com')) {
      return route.fulfill({ status: 200, contentType: 'text/css', body: '/* mock font */' });
    }
    return route.abort();
  });

  try {
    const page = await context.newPage();
    await page.goto(`${baseUrl}${TARGET_PATH}`, { waitUntil: 'load' });

    // Step 1: Validate static non-animated baseline and media query match
    const motionMetrics = await page.evaluate(() => {
      const header = document.querySelector('header');
      const section = document.querySelector('section');
      const body = document.body;
      const html = document.documentElement;

      const headerStyle = getComputedStyle(header);
      const sectionStyle = getComputedStyle(section);
      const bodyStyle = getComputedStyle(body);

      return {
        matchesReduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        headerAnim: headerStyle.animationName,
        headerTrans: headerStyle.transitionDuration,
        sectionAnim: sectionStyle.animationName,
        sectionTrans: sectionStyle.transitionDuration,
        bodyAnim: bodyStyle.animationName,
        bodyTrans: bodyStyle.transitionDuration,
        htmlScrollWidth: html.scrollWidth,
        htmlClientWidth: html.clientWidth,
        bodyScrollWidth: body.scrollWidth,
        bodyClientWidth: body.clientWidth,
      };
    });

    assert.equal(
      motionMetrics.matchesReduced,
      reducedMotion === 'reduce',
      `${tag}: matchMedia matches reducedMotion preference`
    );
    assert.equal(motionMetrics.headerAnim, 'none', `${tag}: header has no animation`);
    assert.equal(motionMetrics.sectionAnim, 'none', `${tag}: section has no animation`);
    assert.equal(motionMetrics.bodyAnim, 'none', `${tag}: body has no animation`);
    assert.ok(
      motionMetrics.htmlScrollWidth <= viewport.width,
      `${tag}: html scrollWidth (${motionMetrics.htmlScrollWidth}) <= viewport width (${viewport.width})`
    );
    assert.ok(
      motionMetrics.bodyScrollWidth <= viewport.width,
      `${tag}: body scrollWidth (${motionMetrics.bodyScrollWidth}) <= viewport width (${viewport.width})`
    );

    // Step 2: Keyboard focus navigation and visible focus indicator check
    await page.locator('.skip-link').focus();

    const focusMetrics = await page.evaluate(() => {
      const active = document.activeElement;
      if (!active) return null;
      const style = getComputedStyle(active);
      const rect = active.getBoundingClientRect();
      return {
        tagName: active.tagName,
        className: active.className,
        href: active.getAttribute('href'),
        outlineStyle: style.outlineStyle,
        outlineWidth: parseFloat(style.outlineWidth),
        outlineColor: style.outlineColor,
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
      };
    });

    assert.ok(focusMetrics, `${tag}: an interactive element must receive focus after Tab`);
    assert.equal(focusMetrics.tagName, 'A', `${tag}: skip link receives focus`);
    assert.notEqual(focusMetrics.outlineStyle, 'none', `${tag}: focused element must have a visible outlineStyle`);
    assert.ok(focusMetrics.outlineWidth >= 2, `${tag}: outlineWidth (${focusMetrics.outlineWidth}px) must be >= 2px`);
    assert.notEqual(
      focusMetrics.outlineColor,
      'rgba(0, 0, 0, 0)',
      `${tag}: outlineColor must not be transparent`
    );
    assert.ok(focusMetrics.rect.width > 0, `${tag}: focused element must have non-zero width`);
    assert.ok(focusMetrics.rect.height > 0, `${tag}: focused element must have non-zero height`);
    assert.ok(focusMetrics.rect.left >= 0, `${tag}: focused element left >= 0`);
    assert.ok(focusMetrics.rect.top >= 0, `${tag}: focused element top (${focusMetrics.rect.top}) >= 0`);
    assert.ok(
      focusMetrics.rect.right <= viewport.width,
      `${tag}: focused element right (${focusMetrics.rect.right}) <= viewport width (${viewport.width})`
    );

    assert.deepEqual(pageErrors, [], `${tag}: no page errors expected`);
    assert.deepEqual(consoleErrors, [], `${tag}: no console errors expected`);

    await page.screenshot({ path: path.join(EVIDENCE_DIR, `screenshot-${tag}.png`) });

    return {
      tag,
      motionMetrics,
      focusMetrics,
      status: 'PASS',
    };
  } finally {
    await context.close();
  }
}

async function run() {
  await fs.mkdir(EVIDENCE_DIR, { recursive: true });
  const { server, baseUrl } = await startStaticServer(REPO_ROOT);
  const browser = await chromium.launch({ headless: true });

  const results = {
    task: 'R18-T029',
    result: 'FAIL',
    timestamp: new Date().toISOString(),
    node: process.version,
    playwright: '1.65.1',
    chromium: browser.version(),
    page: TARGET_PATH,
    runs: [],
    unexpectedPageErrors: [],
  };

  try {
    // Phase 1: Desktop (1280x800) under no-preference and reduce
    const desktopNoPref = await verifyViewport(browser, baseUrl, VIEWPORTS[0], 'no-preference');
    results.runs.push(desktopNoPref);
    console.log('phase 1a (desktop no-preference): ok');

    const desktopReduce = await verifyViewport(browser, baseUrl, VIEWPORTS[0], 'reduce');
    results.runs.push(desktopReduce);
    console.log('phase 1b (desktop reduced-motion): ok');

    // Phase 2: Mobile (360x800) under reduce
    const mobileReduce = await verifyViewport(browser, baseUrl, VIEWPORTS[1], 'reduce');
    results.runs.push(mobileReduce);
    console.log('phase 2 (mobile reduced-motion & focus): ok');

    // Phase 3: Deliberate mutation failure check (removing focus outline strictly fails)
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      await page.goto(`${baseUrl}${TARGET_PATH}`, { waitUntil: 'load' });

      // Deliberately strip focus outline
      await page.addStyleTag({
        content: '*:focus, *:focus-visible { outline: none !important; }',
      });

      await page.keyboard.press('Tab');
      const mutatedOutline = await page.$eval(':focus', (el) => getComputedStyle(el).outlineStyle);

      let caughtMutation = false;
      try {
        assert.notEqual(mutatedOutline, 'none', 'Must have visible outline');
      } catch {
        caughtMutation = true;
      }

      assert.equal(
        caughtMutation,
        true,
        'Deliberately stripped focus outline must fail strict assertion'
      );
      await context.close();
      console.log('phase 3 (deliberate mutation check caught): ok');
    }

    // Phase 4: COURSE_FORCE_FAILURE Check
    if (process.env.COURSE_FORCE_FAILURE === '1') {
      assert.fail('Intentional assertion failure for COURSE_FORCE_FAILURE test');
    }

    results.result = 'PASS';
    await fs.writeFile(
      path.join(EVIDENCE_DIR, 'results.json'),
      JSON.stringify(results, null, 2) + '\n',
      'utf-8'
    );

    console.log('PASS r18-t029');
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
  console.error('FAIL r18-t029:', err);
  process.exit(1);
});
