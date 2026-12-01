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
const WORK_DIR = path.join(ROOT, 'work', 'R18-T050');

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

function rectsOverlap(a, b, tolerance = 1) {
  return !(
    a.right <= b.left + tolerance ||
    b.right <= a.left + tolerance ||
    a.bottom <= b.top + tolerance ||
    b.bottom <= a.top + tolerance
  );
}

async function verifyViewport(browser, baseUrl, width, height) {
  const label = `${width}x${height}`;
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  const pageErrors = [];
  const failedLocalResponses = [];

  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.url().startsWith(baseUrl) && res.status() >= 400) {
      failedLocalResponses.push({ url: res.url(), status: res.status() });
    }
  });

  try {
    await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });

    // Attach radio event tracker
    await page.evaluate(() => {
      window.__radioEvents = [];
      const form = document.querySelector('form');
      form.addEventListener('input', (e) => {
        window.__radioEvents.push({ type: 'input', value: e.target.value, checked: e.target.checked });
      });
      form.addEventListener('change', (e) => {
        window.__radioEvents.push({ type: 'change', value: e.target.value, checked: e.target.checked });
      });
    });

    // Exercise radio selection events across all options
    for (const val of ['cherry', 'banana', 'strawberry', 'banana']) {
      await page.click(`input[type="radio"][value="${val}"]`);
    }
    await page.waitForTimeout(350);

    const layout = await page.evaluate(() => {
      const doc = document.documentElement;
      const vw = window.innerWidth;
      const overflowElements = [];
      for (const el of document.querySelectorAll('body, body *')) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        if (r.right > vw + 1 || r.left < -1) {
          overflowElements.push({
            tag: el.tagName.toLowerCase(),
            left: r.left,
            right: r.right,
            width: r.width,
          });
        }
      }

      const form = document.querySelector('form').getBoundingClientRect().toJSON();
      const fieldset = document.querySelector('fieldset').getBoundingClientRect().toJSON();
      const legend = document.querySelector('legend').getBoundingClientRect().toJSON();
      const paragraphs = [...document.querySelectorAll('form p')].map((p) =>
        p.getBoundingClientRect().toJSON()
      );
      const labels = [...document.querySelectorAll('label')].map((l) => ({
        text: l.textContent.trim(),
        rect: l.getBoundingClientRect().toJSON(),
      }));
      const radios = [...document.querySelectorAll('input[type="radio"][name="fruit"]')].map((r) => ({
        value: r.value,
        checked: r.checked,
        rect: r.getBoundingClientRect().toJSON(),
        appearance: getComputedStyle(r).appearance,
        beforeTransform: getComputedStyle(r, '::before').transform,
      }));

      return {
        innerWidth: vw,
        docClientWidth: doc.clientWidth,
        docScrollWidth: doc.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
        horizontalOverflowPx: Math.max(0, doc.scrollWidth - doc.clientWidth),
        overflowElements,
        form,
        fieldset,
        legend,
        paragraphs,
        labels,
        radios,
        events: window.__radioEvents,
      };
    });

    // Overflow & boundary assertions
    assert.equal(layout.docScrollWidth <= layout.docClientWidth, true,
      `${label}: unexpected horizontal overflow (${layout.docScrollWidth} > ${layout.docClientWidth})`);
    assert.equal(layout.bodyScrollWidth <= width, true,
      `${label}: body.scrollWidth (${layout.bodyScrollWidth}) > ${width}`);
    assert.deepEqual(layout.overflowElements, [],
      `${label}: elements overflow viewport: ${JSON.stringify(layout.overflowElements)}`);
    assert.equal(layout.form.left >= 0 && layout.form.right <= width + 1, true, `${label}: form out of bounds`);
    assert.equal(layout.fieldset.left >= 0 && layout.fieldset.right <= width + 1, true, `${label}: fieldset out of bounds`);
    assert.equal(layout.legend.left >= 0 && layout.legend.right <= width + 1, true, `${label}: legend clipped`);

    // Content order & non-overlap assertions
    assert.equal(layout.legend.bottom <= layout.paragraphs[0].top + 1, true,
      `${label}: legend should appear above first option`);
    for (let i = 0; i < layout.paragraphs.length - 1; i += 1) {
      assert.equal(layout.paragraphs[i].bottom <= layout.paragraphs[i + 1].top + 1, true,
        `${label}: option ${i} should appear above option ${i + 1}`);
      assert.equal(rectsOverlap(layout.paragraphs[i], layout.paragraphs[i + 1]), false,
        `${label}: option ${i} and ${i + 1} overlap`);
    }

    // Radio control geometry, styling, and selection event assertions
    assert.deepEqual(layout.labels.map((l) => l.text), ['Cherry', 'Banana', 'Strawberry']);
    for (let i = 0; i < layout.radios.length; i += 1) {
      const r = layout.radios[i];
      const lbl = layout.labels[i];
      assert.equal(r.rect.width, 20, `${label}: radio ${r.value} width should be 20px`);
      assert.equal(r.rect.height, 20, `${label}: radio ${r.value} height should be 20px`);
      assert.equal(r.rect.left >= 0 && r.rect.right <= width + 1, true, `${label}: radio ${r.value} out of bounds`);
      assert.equal(lbl.rect.left >= 0 && lbl.rect.right <= width + 1, true, `${label}: label ${lbl.text} out of bounds`);
      assert.equal(r.appearance, 'none', `${label}: radio ${r.value} should keep custom appearance: none`);
    }

    assert.equal(layout.radios[1].value, 'banana');
    assert.equal(layout.radios[1].checked, true);
    assert.equal(layout.radios[0].checked, false);
    assert.equal(layout.radios[2].checked, false);
    assert.equal(layout.radios[1].beforeTransform, 'matrix(1, 0, 0, 1, 3, 3)');
    assert.equal(layout.radios[0].beforeTransform, 'matrix(0, 0, 0, 0, 3, 3)');
    assert.equal(layout.radios[2].beforeTransform, 'matrix(0, 0, 0, 0, 3, 3)');

    const changeEvents = layout.events.filter((e) => e.type === 'change').map((e) => e.value);
    const inputEvents = layout.events.filter((e) => e.type === 'input').map((e) => e.value);
    assert.deepEqual(changeEvents, ['cherry', 'banana', 'strawberry', 'banana']);
    assert.deepEqual(inputEvents, ['cherry', 'banana', 'strawberry', 'banana']);

    assert.deepEqual(pageErrors, [], `${label}: unexpected pageerrors: ${pageErrors.join('; ')}`);
    assert.deepEqual(failedLocalResponses, [], `${label}: failed local responses: ${JSON.stringify(failedLocalResponses)}`);

    await page.screenshot({ path: path.join(WORK_DIR, `final-${label}.png`), fullPage: true });

    return {
      viewport: label,
      passed: true,
      pageErrors,
      failedLocalResponses,
      docClientWidth: layout.docClientWidth,
      docScrollWidth: layout.docScrollWidth,
      horizontalOverflowPx: layout.horizontalOverflowPx,
      formRect: layout.form,
      radios: layout.radios,
      changeEvents,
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
    const res360 = await verifyViewport(browser, baseUrl, 360, 800);
    const res1280 = await verifyViewport(browser, baseUrl, 1280, 800);
    const summary = {
      verifiedAt: new Date().toISOString(),
      target: 'html/forms/custom-radio-styles/index.html',
      results: {
        '360x800': res360,
        '1280x800': res1280,
      },
    };
    await fs.writeFile(path.join(WORK_DIR, 'after-results.json'), JSON.stringify(summary, null, 2));
    console.log('PASS: R18-T050 layout & radio selection checks passed at 360x800 and 1280x800');
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
