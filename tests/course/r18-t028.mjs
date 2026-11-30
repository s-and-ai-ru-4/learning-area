// R18-T028 regression test: Keep fixture text as text (Safe text rendering)
// Target: tools-testing/cross-browser-testing/automation/index.html & text-rendering.html
// Run from repo root: node tests/course/r18-t028.mjs

import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const EVIDENCE_DIR = path.join(REPO_ROOT, 'work', 'R18-T028');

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

async function run() {
  await fs.mkdir(EVIDENCE_DIR, { recursive: true });
  const { server, baseUrl } = await startStaticServer(REPO_ROOT);
  const browser = await chromium.launch({ headless: true });

  const results = {
    task: 'R18-T028',
    result: 'FAIL',
    timestamp: new Date().toISOString(),
    node: process.version,
    playwright: '1.65.1',
    chromium: browser.version(),
    pagesTested: [
      '/tools-testing/cross-browser-testing/automation/index.html',
      '/tools-testing/cross-browser-testing/automation/text-rendering.html',
    ],
    phases: [],
    unexpectedPageErrors: [],
  };

  try {
    // ---- Phase 1: Baseline check on index.html (safe text rendering via textContent) ----
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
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
      await page.goto(`${baseUrl}/tools-testing/cross-browser-testing/automation/index.html`, {
        waitUntil: 'load',
      });

      const baseline = await page.evaluate(() => {
        const paragraphs = Array.from(document.querySelectorAll('body > p')).map((p) => ({
          text: p.textContent.trim(),
          childCount: p.childElementCount,
          textAlign: getComputedStyle(p).textAlign,
        }));
        const bodyDisplay = getComputedStyle(document.body).display;
        return {
          totalParagraphs: paragraphs.length,
          paragraphs,
          bodyDisplay,
        };
      });

      // Assert total paragraphs: 1 initial empty <p> + 4 rendered by forEach
      assert.equal(baseline.totalParagraphs, 5, '5 paragraphs in body');
      assert.equal(baseline.paragraphs[0].text, '', '1st paragraph is empty placeholder');
      assert.equal(baseline.paragraphs[1].text, '1. Chris');
      assert.equal(baseline.paragraphs[2].text, '2. Bob');
      assert.equal(baseline.paragraphs[3].text, '3. Mark');
      assert.equal(baseline.paragraphs[4].text, '4. Paul');
      assert.equal(baseline.bodyDisplay, 'flex', 'Body uses flexbox layout');

      // Verify that every rendered paragraph has 0 child elements (rendered purely as text)
      for (let i = 1; i < baseline.paragraphs.length; i++) {
        assert.equal(baseline.paragraphs[i].childCount, 0, `Paragraph ${i} must have 0 child elements`);
      }

      assert.deepEqual(pageErrors, [], 'No page errors expected on index.html');
      assert.deepEqual(consoleErrors, [], 'No console errors expected on index.html');
      assert.deepEqual(externalRequests, [], 'No external requests expected on index.html');

      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'screenshot-baseline.png') });
      results.phases.push({ name: 'index-baseline', status: 'PASS' });
      await context.close();
      console.log('phase 1 (index.html baseline safe text): ok');
    }

    // ---- Phase 2: Safe text rendering companion (text-rendering.html) ----
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const pageErrors = [];
      const consoleErrors = [];

      context.on('page', (p) => {
        p.on('pageerror', (err) => pageErrors.push(err.message));
        p.on('console', (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
      });

      await context.addInitScript(() => {
        window.__xssTriggered = false;
      });

      const page = await context.newPage();
      await page.goto(`${baseUrl}/tools-testing/cross-browser-testing/automation/text-rendering.html`, {
        waitUntil: 'load',
      });

      const testPayloads = [
        '<img src=x onerror="window.__xssTriggered = true"> & <b>bold text</b>',
        '<script>window.__xssTriggered = true</script><svg onload="window.__xssTriggered = true">test</svg>',
        'Plain text item without markup',
        '"><script>window.__xssTriggered = true</script><a href="javascript:void(0)">link</a>',
      ];

      for (const payload of testPayloads) {
        await page.fill('#text-input', payload);
        await page.click('#submit-btn');

        // Allow microtasks and any potential handler execution
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 20))));

        const evalResult = await page.evaluate(() => {
          const out = document.getElementById('rendered-output');
          const rect = out.getBoundingClientRect();
          return {
            text: out.textContent,
            childCount: out.childElementCount,
            injectedTags: out.querySelectorAll('img, b, script, svg, a').length,
            xssTriggered: window.__xssTriggered,
            width: rect.width,
            height: rect.height,
          };
        });

        assert.equal(evalResult.text, payload, `Output textContent must match payload exactly for "${payload}"`);
        assert.equal(evalResult.childCount, 0, `Payload "${payload}" must not create child elements`);
        assert.equal(evalResult.injectedTags, 0, `Payload "${payload}" must not inject HTML tags`);
        assert.equal(evalResult.xssTriggered, false, `Payload "${payload}" must not trigger any XSS handler`);
        assert.ok(evalResult.width > 0 && evalResult.height > 0, 'Output region must be rendered with non-zero dimensions');
      }

      assert.deepEqual(pageErrors, [], 'No page errors expected on text-rendering.html');
      assert.deepEqual(consoleErrors, [], 'No console errors expected on text-rendering.html');

      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'screenshot-companion.png') });
      results.phases.push({ name: 'companion-safe-text', status: 'PASS' });
      await context.close();
      console.log('phase 2 (companion safe text rendering): ok');
    }

    // ---- Phase 3: Deliberate Unsafe Rendering Mutation Check ----
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      await page.goto(`${baseUrl}/tools-testing/cross-browser-testing/automation/text-rendering.html`, {
        waitUntil: 'load',
      });

      // Deliberately simulate unsafe innerHTML injection
      const unsafePayload = '<b id="unsafe-injected">bold markup</b>';
      await page.evaluate((payload) => {
        const out = document.getElementById('rendered-output');
        out.innerHTML = payload; // Unsafe assignment
      }, unsafePayload);

      const checkUnsafe = await page.evaluate(() => {
        const out = document.getElementById('rendered-output');
        return out.childElementCount;
      });

      let caughtUnsafeMutation = false;
      try {
        assert.equal(checkUnsafe, 0, 'Must have 0 child elements');
      } catch {
        caughtUnsafeMutation = true;
      }

      assert.equal(caughtUnsafeMutation, true, 'Deliberate unsafe markup injection must fail strict childCount assertion');
      await context.close();
      console.log('phase 3 (deliberate unsafe mutation check caught): ok');
    }

    // ---- Phase 4: COURSE_FORCE_FAILURE Check ----
    if (process.env.COURSE_FORCE_FAILURE === '1') {
      assert.fail('Intentional assertion failure for COURSE_FORCE_FAILURE test');
    }

    results.result = 'PASS';
    await fs.writeFile(
      path.join(EVIDENCE_DIR, 'results.json'),
      JSON.stringify(results, null, 2) + '\n',
      'utf-8'
    );

    console.log('PASS r18-t028');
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
  console.error('FAIL r18-t028:', err);
  process.exit(1);
});
