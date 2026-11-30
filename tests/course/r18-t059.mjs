import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');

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
      const data = await fs.readFile(filePath);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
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
  const context = await browser.newContext({ viewport, reducedMotion });
  const page = await context.newPage();
  const pageErrors = [];
  const consoleErrors = [];

  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  try {
    await page.goto(`${baseUrl}/html/forms/sending-form-data/get-method.html`, { waitUntil: 'networkidle' });

    const staticCheck = await page.evaluate(() => {
      const form = document.querySelector('form');
      const say = document.getElementById('say');
      const to = document.querySelector('input[name="to"]');
      const btn = document.querySelector('button');
      const sayStyle = getComputedStyle(say);
      const btnStyle = getComputedStyle(btn);
      return {
        formWidth: getComputedStyle(form).width,
        sayValue: say.value,
        toValue: to.value,
        sayRect: say.getBoundingClientRect().toJSON(),
        btnRect: btn.getBoundingClientRect().toJSON(),
        sayAnim: sayStyle.animationName,
        sayTrans: sayStyle.transitionDuration,
        btnAnim: btnStyle.animationName,
        btnTrans: btnStyle.transitionDuration,
        matchesReduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      };
    });

    assert.equal(staticCheck.formWidth, '420px');
    assert.equal(staticCheck.sayValue, 'Hi');
    assert.equal(staticCheck.toValue, 'Mom');
    assert.ok(staticCheck.sayRect.width > 0 && staticCheck.sayRect.height > 0);
    assert.ok(staticCheck.btnRect.width > 0 && staticCheck.btnRect.height > 0);
    assert.equal(staticCheck.sayAnim, 'none');
    assert.equal(staticCheck.sayTrans, '0s');
    assert.equal(staticCheck.btnAnim, 'none');
    assert.equal(staticCheck.btnTrans, '0s');
    assert.equal(staticCheck.matchesReduced, reducedMotion === 'reduce');

    // Keyboard focus traversal and visible focus indicator check
    await page.keyboard.press('Tab');
    const sayFocus = await page.evaluate(() => {
      const active = document.activeElement;
      const st = getComputedStyle(active);
      return {
        id: active?.id,
        outlineStyle: st.outlineStyle,
        outlineWidth: parseFloat(st.outlineWidth),
      };
    });
    assert.equal(sayFocus.id, 'say');
    assert.notEqual(sayFocus.outlineStyle, 'none', 'Focused #say must have a visible outline');
    assert.ok(sayFocus.outlineWidth > 0, 'Focused #say outlineWidth must be > 0');

    // Verify input remains usable under reduced motion
    await page.keyboard.press('End');
    await page.keyboard.type('!');
    assert.equal(await page.locator('#say').inputValue(), 'Hi!');

    // Tab to next input and button
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('name')), 'to');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'BUTTON');

    assert.deepEqual(pageErrors, [], 'No page errors expected');
    assert.deepEqual(consoleErrors, [], 'No console errors expected');
  } finally {
    await context.close();
  }
}

async function run() {
  const { server, baseUrl } = await startStaticServer(REPO_ROOT);
  const browser = await chromium.launch({ headless: true });

  try {
    await verifyViewport(browser, baseUrl, { width: 1280, height: 800 }, 'no-preference');
    console.log('phase 1 (1280px no-preference): ok');

    await verifyViewport(browser, baseUrl, { width: 1280, height: 800 }, 'reduce');
    console.log('phase 2 (1280px reduced-motion): ok');

    await verifyViewport(browser, baseUrl, { width: 375, height: 667 }, 'reduce');
    console.log('phase 3 (375px reduced-motion & focus): ok');

    console.log('PASS r18-t059');
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((err) => {
  console.error('FAIL r18-t059:', err);
  process.exit(1);
});
