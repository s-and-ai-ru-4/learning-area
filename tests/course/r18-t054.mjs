import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const TARGET_DIR = path.join(ROOT, 'html', 'forms', 'custom-radio-styles');
const WORK_DIR = path.join(ROOT, 'work', 'R18-T054');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

function startStaticServer(rootDir) {
  const server = http.createServer(async (req, res) => {
    try {
      const reqPath = (req.url || '/').split('?')[0];
      const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
      const fullPath = path.resolve(rootDir, rel);
      if (!fullPath.startsWith(rootDir + path.sep) && fullPath !== rootDir) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      const data = await fs.readFile(fullPath);
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function waitForServerReady(url, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`Server at ${url} did not become ready within ${timeoutMs}ms`);
}

async function verifyIdempotency(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const pageErrors = [];
  const failedResponses = [];

  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.url().startsWith(baseUrl) && res.status() >= 400) {
      failedResponses.push({ url: res.url(), status: res.status() });
    }
  });

  await page.addInitScript(() => {
    const activeTimeouts = new Set();
    const activeIntervals = new Set();
    const activeRafs = new Set();

    const origSetTimeout = window.setTimeout.bind(window);
    const origClearTimeout = window.clearTimeout.bind(window);
    const origSetInterval = window.setInterval.bind(window);
    const origClearInterval = window.clearInterval.bind(window);
    const origRaf = window.requestAnimationFrame.bind(window);
    const origCancelRaf = window.cancelAnimationFrame.bind(window);

    let timeoutsCreated = 0;
    let intervalsCreated = 0;
    let rafsCreated = 0;
    let pageListenersAdded = 0;
    let pageListenersActive = 0;

    const origAdd = EventTarget.prototype.addEventListener;
    const origRemove = EventTarget.prototype.removeEventListener;
    window.__harnessLock = false;

    EventTarget.prototype.addEventListener = function (type, listener, options) {
      if (!window.__harnessLock) {
        pageListenersAdded += 1;
        pageListenersActive += 1;
      }
      return origAdd.call(this, type, listener, options);
    };
    EventTarget.prototype.removeEventListener = function (type, listener, options) {
      if (!window.__harnessLock && pageListenersActive > 0) {
        pageListenersActive -= 1;
      }
      return origRemove.call(this, type, listener, options);
    };

    window.setTimeout = (...args) => {
      timeoutsCreated += 1;
      const fn = args[0];
      const wrapped = (...cbArgs) => {
        activeTimeouts.delete(id);
        return typeof fn === 'function' ? fn(...cbArgs) : undefined;
      };
      const id = origSetTimeout(wrapped, args[1], ...args.slice(2));
      activeTimeouts.add(id);
      return id;
    };
    window.clearTimeout = (id) => {
      activeTimeouts.delete(id);
      return origClearTimeout(id);
    };
    window.setInterval = (...args) => {
      intervalsCreated += 1;
      const id = origSetInterval(args[0], args[1], ...args.slice(2));
      activeIntervals.add(id);
      return id;
    };
    window.clearInterval = (id) => {
      activeIntervals.delete(id);
      return origClearInterval(id);
    };
    window.requestAnimationFrame = (cb) => {
      rafsCreated += 1;
      const id = origRaf((ts) => {
        activeRafs.delete(id);
        cb(ts);
      });
      activeRafs.add(id);
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      activeRafs.delete(id);
      return origCancelRaf(id);
    };

    window.__getRuntimeMetrics = () => ({
      timeoutsCreated,
      intervalsCreated,
      rafsCreated,
      activeTimeouts: activeTimeouts.size,
      activeIntervals: activeIntervals.size,
      activeRafs: activeRafs.size,
      pageListenersAdded,
      pageListenersActive,
    });
  });

  try {
    const cycleResults = [];

    for (let cycle = 1; cycle <= 3; cycle += 1) {
      if (cycle === 1) {
        await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
      } else {
        await page.reload({ waitUntil: 'domcontentloaded' });
      }

      const initialSnapshot = await page.evaluate(() => {
        const form = document.querySelector('form');
        const radios = [...document.querySelectorAll('input[type="radio"][name="fruit"]')];
        return {
          hasForm: Boolean(form),
          radioValues: radios.map((r) => r.value),
          checkedCount: radios.filter((r) => r.checked).length,
          domNodeCount: document.querySelectorAll('*').length,
          metrics: window.__getRuntimeMetrics(),
        };
      });

      assert.equal(initialSnapshot.hasForm, true, `Cycle ${cycle}: <form> must exist`);
      assert.deepEqual(initialSnapshot.radioValues, ['cherry', 'banana', 'strawberry']);
      assert.equal(initialSnapshot.checkedCount, 0, `Cycle ${cycle}: no radio checked initially`);
      assert.equal(initialSnapshot.domNodeCount, 19, `Cycle ${cycle}: expected 19 DOM nodes`);
      assert.equal(initialSnapshot.metrics.pageListenersAdded, 0, `Cycle ${cycle}: page adds 0 listeners`);
      assert.equal(initialSnapshot.metrics.timeoutsCreated, 0, `Cycle ${cycle}: 0 timeouts created`);
      assert.equal(initialSnapshot.metrics.intervalsCreated, 0, `Cycle ${cycle}: 0 intervals created`);

      // Install isolated harness listeners for this cycle and track exact event counts
      await page.evaluate(() => {
        window.__harnessLock = true;
        const form = document.querySelector('form');
        window.__events = [];
        window.__onChange = (e) => {
          window.__events.push({ type: 'change', value: e.target.value, checked: e.target.checked });
        };
        window.__onInput = (e) => {
          window.__events.push({ type: 'input', value: e.target.value, checked: e.target.checked });
        };
        form.addEventListener('change', window.__onChange);
        form.addEventListener('input', window.__onInput);
        window.__harnessLock = false;
      });

      const sequence = ['cherry', 'banana', 'strawberry', 'strawberry', 'cherry', 'banana'];
      let expectedChangeCount = 0;
      let prevValue = null;

      for (const val of sequence) {
        const beforeEvents = await page.evaluate(() => window.__events.length);
        await page.click(`input[type="radio"][value="${val}"]`);

        if (val !== prevValue) {
          expectedChangeCount += 1;
        }
        prevValue = val;

        const stepState = await page.evaluate((targetVal) => {
          const radios = [...document.querySelectorAll('input[type="radio"][name="fruit"]')];
          const checked = radios.filter((r) => r.checked).map((r) => r.value);
          const beforeTransforms = Object.fromEntries(
            radios.map((r) => [r.value, getComputedStyle(r, '::before').transform])
          );
          return {
            events: window.__events,
            checked,
            domNodeCount: document.querySelectorAll('*').length,
            appearance: getComputedStyle(radios[0]).appearance,
            targetTransform: beforeTransforms[targetVal],
            metrics: window.__getRuntimeMetrics(),
          };
        }, val);

        const deltaEvents = stepState.events.length - beforeEvents;
        const changeEvents = stepState.events.filter((e) => e.type === 'change');
        const inputEvents = stepState.events.filter((e) => e.type === 'input');

        if (deltaEvents > 0) {
          assert.equal(deltaEvents, 2, `Cycle ${cycle} (${val}): expected exactly 1 input + 1 change`);
        }
        assert.equal(changeEvents.length, expectedChangeCount, `Cycle ${cycle} (${val}): duplicate change event`);
        assert.equal(inputEvents.length, expectedChangeCount, `Cycle ${cycle} (${val}): duplicate input event`);
        assert.deepEqual(stepState.checked, [val], `Cycle ${cycle}: mutual exclusion failed`);
        assert.equal(stepState.domNodeCount, 19, `Cycle ${cycle}: DOM node count drifted`);
        assert.equal(stepState.appearance, 'none', `Cycle ${cycle}: custom appearance: none missing`);
        assert.equal(stepState.metrics.activeTimeouts, 0);
        assert.equal(stepState.metrics.activeIntervals, 0);
        assert.equal(stepState.metrics.activeRafs, 0);
      }

      // Wait for CSS transition (~300ms) and verify ::before scale(1) on checked vs scale(0) on unchecked
      await page.waitForTimeout(380);
      const styledState = await page.evaluate(() => {
        const radios = [...document.querySelectorAll('input[type="radio"][name="fruit"]')];
        return Object.fromEntries(
          radios.map((r) => [
            r.value,
            {
              checked: r.checked,
              transform: getComputedStyle(r, '::before').transform,
            },
          ])
        );
      });

      assert.equal(styledState.banana.checked, true);
      assert.equal(styledState.banana.transform, 'matrix(1, 0, 0, 1, 3, 3)');
      assert.equal(styledState.cherry.checked, false);
      assert.equal(styledState.cherry.transform, 'matrix(0, 0, 0, 0, 3, 3)');
      assert.equal(styledState.strawberry.checked, false);
      assert.equal(styledState.strawberry.transform, 'matrix(0, 0, 0, 0, 3, 3)');

      // Clean up harness listeners and verify no events fire after cleanup
      const afterCleanup = await page.evaluate(() => {
        window.__harnessLock = true;
        const form = document.querySelector('form');
        const beforeCount = window.__events.length;
        form.removeEventListener('change', window.__onChange);
        form.removeEventListener('input', window.__onInput);
        form.reset();
        document.querySelector('input[type="radio"][value="cherry"]').click();
        const afterCount = window.__events.length;
        window.__harnessLock = false;
        return {
          beforeCount,
          afterCount,
          domNodeCount: document.querySelectorAll('*').length,
          metrics: window.__getRuntimeMetrics(),
        };
      });

      assert.equal(afterCleanup.afterCount, afterCleanup.beforeCount, `Cycle ${cycle}: listener leaked after cleanup`);
      assert.equal(afterCleanup.domNodeCount, 19);
      assert.equal(afterCleanup.metrics.activeTimeouts, 0);
      assert.equal(afterCleanup.metrics.activeIntervals, 0);
      assert.equal(afterCleanup.metrics.activeRafs, 0);
      assert.equal(afterCleanup.metrics.pageListenersActive, 0);

      cycleResults.push({
        cycle,
        initialDomNodeCount: initialSnapshot.domNodeCount,
        expectedChangeCount,
        finalDomNodeCount: afterCleanup.domNodeCount,
        styledState,
        metrics: afterCleanup.metrics,
      });
    }

    assert.deepEqual(pageErrors, [], `Unexpected pageerrors: ${pageErrors.join('; ')}`);
    assert.deepEqual(failedResponses, [], `Failed local requests: ${JSON.stringify(failedResponses)}`);

    return {
      passed: true,
      cyclesVerified: cycleResults.length,
      pageErrors,
      failedResponses,
      cycleResults,
    };
  } finally {
    await context.close();
  }
}

async function main() {
  await fs.mkdir(WORK_DIR, { recursive: true });
  const { server, port } = await startStaticServer(TARGET_DIR);
  const baseUrl = `http://127.0.0.1:${port}`;
  let browser;
  try {
    await waitForServerReady(`${baseUrl}/index.html`);
    browser = await chromium.launch();
    const results = await verifyIdempotency(browser, baseUrl);
    const summary = {
      verifiedAt: new Date().toISOString(),
      target: 'html/forms/custom-radio-styles/index.html',
      results,
    };
    await fs.writeFile(path.join(WORK_DIR, 'after-results.json'), JSON.stringify(summary, null, 2));
    console.log('PASS: R18-T054 idempotency, listener/timer cleanup, and custom radio toggle checks passed');
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
