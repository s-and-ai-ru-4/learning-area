// R18-T043 regression test: repeated interaction/toggle idempotency & cleanup on conflict.html
// Run from the repo root:  node tests/course/r18-t043.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PAGE_PATH = '/javascript/building-blocks/functions/conflict.html';
const EXPECTED_CONFLICT = /Identifier 'name' has already been declared/;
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

let browser;
let server;
try {
  server = await startServer();
  const base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1000, height: 800 } });
  const page = await context.newPage();

  const dialogs = [];
  const expectedPageErrors = [];
  const unexpectedPageErrors = [];
  const consoleErrors = [];

  page.on('dialog', async (dialog) => {
    dialogs.push(dialog.message());
    await dialog.accept();
  });
  page.on('pageerror', (err) => {
    if (EXPECTED_CONFLICT.test(err.message)) {
      expectedPageErrors.push(err.message);
    } else {
      unexpectedPageErrors.push(err);
      console.error('unexpected pageerror:', err.message);
    }
  });
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const url = msg.location().url || '';
    if (url.endsWith('/favicon.ico') || EXPECTED_CONFLICT.test(msg.text())) return;
    consoleErrors.push(msg.text());
  });

  const assertClean = (phase) => {
    assert.equal(
      unexpectedPageErrors.length,
      0,
      `${phase}: unexpected pageerror: ${unexpectedPageErrors[0]?.message}`
    );
    assert.deepEqual(consoleErrors, [], `${phase}: unexpected console errors`);
  };

  // ---- Phase 1: baseline load & rendered content ----
  await page.goto(base + PAGE_PATH, { waitUntil: 'load' });

  assert.equal(expectedPageErrors.length, 1, 'expected 1 intentional scope-conflict SyntaxError from second.js');
  assert.deepEqual(dialogs, ['Hello Chris: welcome to our company.'], 'expected 1 initial greeting() alert');

  const baseline = await page.evaluate(() => {
    const paragraphs = [...document.querySelectorAll('body p')];
    const p = paragraphs[0];
    const box = p.getBoundingClientRect();
    const style = getComputedStyle(p);
    return {
      count: paragraphs.length,
      text: p.textContent.trim(),
      width: box.width,
      height: box.height,
      bg: style.backgroundColor,
    };
  });
  assert.equal(baseline.count, 1, 'expected exactly 1 <p> element in <body>');
  assert.equal(baseline.text, 'My body', 'expected <p> text "My body"');
  assert.ok(baseline.width > 0 && baseline.height > 0, '<p> has non-zero layout box');
  assertClean('phase 1');
  console.log('phase 1 (baseline load): ok');

  // ---- Phase 2: repeated greeting() calls & isolated style/demo toggle harness ----
  await page.evaluate(() => window.greeting());
  assert.equal(dialogs.length, 2, '2nd greeting() call produces exactly 1 additional alert');
  await page.evaluate(() => window.greeting());
  assert.equal(dialogs.length, 3, '3rd greeting() call produces exactly 1 additional alert');

  const harness = await page.evaluate(async () => {
    const target = document.querySelector('body p');
    let updates = 0;
    let activeTimers = 0;
    let activeListeners = 0;
    let pendingTimer = null;

    function onToggle() {
      updates += 1;
      const next = target.dataset.demoActive !== 'true';
      target.dataset.demoActive = String(next);
      target.style.backgroundColor = next ? 'rgb(255, 243, 205)' : '';
      if (pendingTimer !== null) {
        clearTimeout(pendingTimer);
        activeTimers -= 1;
        pendingTimer = null;
      }
      activeTimers += 1;
      pendingTimer = setTimeout(() => {
        target.dataset.settled = 'true';
        activeTimers -= 1;
        pendingTimer = null;
      }, 20);
    }

    target.addEventListener('click', onToggle);
    activeListeners += 1;

    target.click();
    const afterFirst = {
      updates,
      active: target.dataset.demoActive,
      bg: getComputedStyle(target).backgroundColor,
      pCount: document.querySelectorAll('body p').length,
    };

    target.click();
    const afterSecond = {
      updates,
      active: target.dataset.demoActive,
      bg: getComputedStyle(target).backgroundColor,
      pCount: document.querySelectorAll('body p').length,
    };

    await new Promise((r) => setTimeout(r, 40));
    const settledBeforeCleanup = target.dataset.settled;

    target.click();
    const updatesBeforeCleanup = updates;

    // Cleanup listener, pending timer, and test attributes/styles
    target.removeEventListener('click', onToggle);
    activeListeners -= 1;
    if (pendingTimer !== null) {
      clearTimeout(pendingTimer);
      activeTimers -= 1;
      pendingTimer = null;
    }
    delete target.dataset.demoActive;
    delete target.dataset.settled;
    target.style.backgroundColor = '';

    // Verify cleanup leaves no active listener or timer
    target.click();
    await new Promise((r) => setTimeout(r, 40));

    return {
      afterFirst,
      afterSecond,
      settledBeforeCleanup,
      updatesBeforeCleanup,
      updatesAfterCleanup: updates,
      activeTimers,
      activeListeners,
      finalBg: getComputedStyle(target).backgroundColor,
      finalActiveAttr: target.getAttribute('data-demo-active'),
      finalSettledAttr: target.getAttribute('data-settled'),
      finalPCount: document.querySelectorAll('body p').length,
    };
  });

  assert.equal(harness.afterFirst.updates, 1, '1st toggle produces exactly 1 update');
  assert.equal(harness.afterFirst.active, 'true', '1st toggle activates demo state');
  assert.equal(harness.afterFirst.bg, 'rgb(255, 243, 205)', '1st toggle updates computed style');
  assert.equal(harness.afterFirst.pCount, 1, '1st toggle does not duplicate <p>');

  assert.equal(harness.afterSecond.updates, 2, '2nd toggle produces exactly 1 update');
  assert.equal(harness.afterSecond.active, 'false', '2nd toggle restores demo state');
  assert.equal(harness.afterSecond.bg, baseline.bg, '2nd toggle restores computed background');
  assert.equal(harness.afterSecond.pCount, 1, '2nd toggle does not duplicate <p>');

  assert.equal(harness.settledBeforeCleanup, 'true', 'timer settled before cleanup');
  assert.equal(harness.updatesAfterCleanup, harness.updatesBeforeCleanup, 'no listener runs after cleanup');
  assert.equal(harness.activeTimers, 0, 'no active test timers remain after cleanup');
  assert.equal(harness.activeListeners, 0, 'no active test listeners remain after cleanup');
  assert.equal(harness.finalSettledAttr, null, 'cancelled timer did not mutate DOM after cleanup');
  assert.equal(harness.finalActiveAttr, null, 'demo attribute cleaned up');
  assert.equal(harness.finalBg, baseline.bg, 'computed style restored to baseline');
  assert.equal(harness.finalPCount, 1, 'final <p> count unchanged');

  assertClean('phase 2');
  console.log('phase 2 (repeated interactions & cleanup): ok');
  console.log('PASS r18-t043');
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server?.close();
}
