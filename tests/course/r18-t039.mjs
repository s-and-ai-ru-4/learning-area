// R18-T039 regression test: prefers-reduced-motion & visible keyboard focus on toggle-switch-example
// Run from the repo root:  node tests/course/r18-t039.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PAGE_PATH = '/html/forms/toggle-switch-example/index.html';
const VIEWPORTS = [
  { name: 'desktop', width: 1000, height: 800 },
  { name: 'mobile', width: 375, height: 800 },
];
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

async function testViewport(browser, base, viewport, reducedMotion) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    reducedMotion,
  });
  const pageErrors = [];
  const consoleErrors = [];

  try {
    const page = await context.newPage();
    page.on('pageerror', (err) => {
      pageErrors.push(err);
      console.error('pageerror:', err.message);
    });
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const url = msg.location().url || '';
      if (url.endsWith('/favicon.ico')) return;
      consoleErrors.push(msg.text());
    });

    await page.goto(base + PAGE_PATH, { waitUntil: 'load' });

    // Tab to focus #power via keyboard so :focus-visible activates
    await page.keyboard.press('Tab');

    const focused = await page.evaluate(() => {
      const el = document.getElementById('power');
      const label = document.querySelector('label[for="power"]');
      const onSpan = document.querySelector('label .on');
      const offSpan = document.querySelector('label .off');
      const style = getComputedStyle(el);
      const beforeStyle = getComputedStyle(el, '::before');
      const box = el.getBoundingClientRect();
      const labelBox = label.getBoundingClientRect();
      return {
        activeId: document.activeElement?.id,
        checked: el.checked,
        outlineStyle: style.outlineStyle,
        outlineWidth: parseFloat(style.outlineWidth),
        outlineOffset: parseFloat(style.outlineOffset),
        outlineColor: style.outlineColor,
        transitionDuration: style.transitionDuration,
        beforeTransitionDuration: beforeStyle.transitionDuration,
        onOpacity: getComputedStyle(onSpan).opacity,
        offOpacity: getComputedStyle(offSpan).opacity,
        bg: style.backgroundColor,
        boxWidth: box.width,
        boxHeight: box.height,
        boxRight: box.right,
        labelWidth: labelBox.width,
        labelHeight: labelBox.height,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });

    const tag = `${viewport.name} (${reducedMotion})`;
    assert.equal(focused.activeId, 'power', `${tag}: Tab focuses #power`);
    assert.equal(focused.checked, false, `${tag}: initially unchecked`);
    assert.notEqual(focused.outlineStyle, 'none', `${tag}: focus outline style visible`);
    assert.ok(focused.outlineWidth >= 2, `${tag}: focus outlineWidth >= 2px`);
    assert.ok(focused.outlineOffset >= 2, `${tag}: focus outlineOffset >= 2px`);
    assert.notEqual(focused.outlineColor, 'rgba(0, 0, 0, 0)', `${tag}: focus outline color non-transparent`);
    assert.ok(focused.boxWidth > 0 && focused.boxHeight > 0, `${tag}: #power has non-zero box`);
    assert.ok(focused.boxRight <= viewport.width, `${tag}: #power fits within viewport`);
    assert.ok(focused.labelWidth > 0 && focused.labelHeight > 0, `${tag}: label has non-zero box`);
    assert.ok(focused.overflow <= 0, `${tag}: no horizontal overflow`);
    assert.equal(focused.onOpacity, '0', `${tag}: On hidden when unchecked`);
    assert.equal(focused.offOpacity, '1', `${tag}: Off visible when unchecked`);

    if (reducedMotion === 'reduce') {
      assert.equal(focused.transitionDuration, '0s', `${tag}: #power transition disabled`);
      assert.equal(focused.beforeTransitionDuration, '0s', `${tag}: ::before transition disabled`);
    } else {
      assert.equal(focused.transitionDuration, '0.4s', `${tag}: normal motion keeps 0.4s transition`);
      assert.equal(focused.beforeTransitionDuration, '0.4s', `${tag}: normal ::before keeps 0.4s transition`);
    }

    // Toggle on via Space key and verify usability & focus remains intact
    await page.keyboard.press('Space');
    const toggledOn = await page.evaluate(() => {
      const el = document.getElementById('power');
      const style = getComputedStyle(el);
      return {
        activeId: document.activeElement?.id,
        checked: el.checked,
        onOpacity: getComputedStyle(document.querySelector('label .on')).opacity,
        offOpacity: getComputedStyle(document.querySelector('label .off')).opacity,
        bg: style.backgroundColor,
        outlineWidth: parseFloat(style.outlineWidth),
      };
    });
    assert.equal(toggledOn.activeId, 'power', `${tag}: #power stays focused after Space`);
    assert.equal(toggledOn.checked, true, `${tag}: Space checks #power`);
    assert.equal(toggledOn.onOpacity, '1', `${tag}: On visible when checked`);
    assert.equal(toggledOn.offOpacity, '0', `${tag}: Off hidden when checked`);
    assert.ok(toggledOn.outlineWidth >= 2, `${tag}: focus outline remains visible after toggle`);
    if (reducedMotion === 'reduce') {
      assert.equal(toggledOn.bg, 'rgb(255, 170, 0)', `${tag}: checked background updates immediately`);
    }

    // Toggle back off via Space key
    await page.keyboard.press('Space');
    const toggledOff = await page.evaluate(() => ({
      checked: document.getElementById('power').checked,
      onOpacity: getComputedStyle(document.querySelector('label .on')).opacity,
      offOpacity: getComputedStyle(document.querySelector('label .off')).opacity,
    }));
    assert.equal(toggledOff.checked, false, `${tag}: second Space unchecks #power`);
    assert.equal(toggledOff.onOpacity, '0', `${tag}: On hidden again`);
    assert.equal(toggledOff.offOpacity, '1', `${tag}: Off visible again`);

    assert.equal(pageErrors.length, 0, `${tag}: unexpected pageerror`);
    assert.deepEqual(consoleErrors, [], `${tag}: unexpected console errors`);
    console.log(`${tag}: ok`);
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

  for (const vp of VIEWPORTS) {
    await testViewport(browser, base, vp, 'no-preference');
    await testViewport(browser, base, vp, 'reduce');
  }

  console.log('PASS r18-t039');
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server?.close();
}
