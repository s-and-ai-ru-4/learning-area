import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const TARGET_DIR = path.join(ROOT, 'javascript', 'apis', 'document-manipulation');
const WORK_DIR = path.join(ROOT, 'work', 'R18-T055');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
};

function startStaticServer(rootDir) {
  const server = http.createServer(async (req, res) => {
    try {
      const reqPath = (req.url || '/').split('?')[0];
      const rel = reqPath === '/' ? 'dom-example.html' : reqPath.replace(/^\/+/, '');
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

async function runInFreshContext(browser, baseUrl, runLabel) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'UTC',
  });

  // Lock deterministic clock and block/stub all non-local external network requests
  await context.clock.install({ time: new Date('2026-01-01T00:00:00.000Z') });
  await context.clock.pauseAt(new Date('2026-01-01T00:00:00.000Z'));

  const localRequests = [];
  const blockedExternalRequests = [];
  const pageErrors = [];
  const failedLocalResponses = [];

  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(baseUrl)) {
      localRequests.push(url.replace(baseUrl, ''));
      return route.continue();
    }
    blockedExternalRequests.push(url);
    if (route.request().isNavigationRequest()) {
      return route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: '<!DOCTYPE html><html><head><title>Stubbed External Target</title></head><body><main>Stubbed Mozilla Homepage</main></body></html>',
      });
    }
    return route.abort('blockedbyclient');
  });

  const page = await context.newPage();
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.url().startsWith(baseUrl) && res.status() >= 400) {
      failedLocalResponses.push({ url: res.url(), status: res.status() });
    }
  });

  // Lock deterministic PRNG in case any script uses randomness
  await page.addInitScript(() => {
    let seed = 42;
    Math.random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
  });

  try {
    await page.goto(`${baseUrl}/dom-example.html`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);

    const state = await page.evaluate(() => {
      const section = document.querySelector('section');
      const img = document.querySelector('img');
      const paragraph = document.querySelector('p');
      const anchor = document.querySelector('a');
      const docEl = document.documentElement;

      const pickStyles = (el) => {
        const cs = getComputedStyle(el);
        return {
          display: cs.display,
          fontFamily: cs.fontFamily,
          fontSize: cs.fontSize,
          lineHeight: cs.lineHeight,
          color: cs.color,
          margin: cs.margin,
          padding: cs.padding,
        };
      };

      return {
        domState: {
          title: document.title,
          bodyHTML: document.body.innerHTML.trim(),
          nowIso: new Date().toISOString(),
          img: {
            src: img.getAttribute('src'),
            alt: img.getAttribute('alt'),
            complete: img.complete,
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight,
          },
          anchor: {
            href: anchor.getAttribute('href'),
            text: anchor.textContent,
          },
          fontCount: document.fonts.size,
        },
        computedLayout: {
          viewport: { width: window.innerWidth, height: window.innerHeight, dpr: window.devicePixelRatio },
          docScrollWidth: docEl.scrollWidth,
          docClientWidth: docEl.clientWidth,
          sectionRect: section.getBoundingClientRect().toJSON(),
          imgRect: img.getBoundingClientRect().toJSON(),
          paragraphRect: paragraph.getBoundingClientRect().toJSON(),
          anchorRect: anchor.getBoundingClientRect().toJSON(),
          bodyStyles: pickStyles(document.body),
          paragraphStyles: pickStyles(paragraph),
          anchorStyles: pickStyles(anchor),
        },
      };
    });

    // Verify local image & anchor teaching state and zero external requests on load
    assert.deepEqual(localRequests, ['/dom-example.html', '/dinosaur.png'],
      `${runLabel}: expected only local html and dinosaur.png requests`);
    assert.deepEqual(blockedExternalRequests, [],
      `${runLabel}: unexpected external network requests on load`);
    assert.equal(state.domState.img.src, 'dinosaur.png');
    assert.equal(state.domState.img.complete, true);
    assert.equal(state.domState.img.naturalWidth, 240);
    assert.equal(state.domState.img.naturalHeight, 210);
    assert.equal(state.domState.anchor.href, 'https://www.mozilla.org/');
    assert.equal(state.domState.anchor.text, 'Mozilla homepage');

    // Verify clicking the external anchor is deterministically stubbed (no public network access)
    await Promise.all([
      page.waitForURL('https://www.mozilla.org/**'),
      page.click('a'),
    ]);
    const stubbedTitle = await page.title();
    const stubbedBody = await page.textContent('main');
    assert.equal(stubbedTitle, 'Stubbed External Target');
    assert.equal(stubbedBody, 'Stubbed Mozilla Homepage');
    assert.deepEqual(blockedExternalRequests, ['https://www.mozilla.org/']);

    assert.deepEqual(pageErrors, [], `${runLabel}: unexpected pageerrors: ${pageErrors.join('; ')}`);
    assert.deepEqual(failedLocalResponses, [], `${runLabel}: failed local responses: ${JSON.stringify(failedLocalResponses)}`);

    return {
      runLabel,
      localRequests,
      blockedExternalRequestsAfterClick: blockedExternalRequests,
      stubbedTitle,
      ...state,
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
    await waitForServerReady(`${baseUrl}/dom-example.html`);
    browser = await chromium.launch();

    const context1 = await runInFreshContext(browser, baseUrl, 'context-1');
    const context2 = await runInFreshContext(browser, baseUrl, 'context-2');

    // Assert exact determinism across two fresh browser contexts
    assert.deepEqual(context1.domState, context2.domState,
      'DOM state differed between two fresh browser contexts');
    assert.deepEqual(context1.computedLayout, context2.computedLayout,
      'Computed layout differed between two fresh browser contexts');
    assert.deepEqual(context1.localRequests, context2.localRequests,
      'Local request sequence differed between two fresh browser contexts');
    assert.deepEqual(context1.blockedExternalRequestsAfterClick, context2.blockedExternalRequestsAfterClick,
      'Stubbed external requests differed between two fresh browser contexts');

    const summary = {
      verifiedAt: new Date().toISOString(),
      target: 'javascript/apis/document-manipulation/dom-example.html',
      deterministicMatch: true,
      contexts: {
        context1,
        context2,
      },
    };
    await fs.writeFile(path.join(WORK_DIR, 'after-results.json'), JSON.stringify(summary, null, 2));
    console.log('PASS: R18-T055 deterministic DOM, layout, and external request stubbing checks passed across two fresh contexts');
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
