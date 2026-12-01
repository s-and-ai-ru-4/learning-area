import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const TARGET_DIR = path.join(ROOT, 'javascript', 'apis', 'video-audio', 'start');
const WORK_DIR = path.join(ROOT, 'work', 'R18-T053');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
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
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const range = req.headers.range;
      if (range && range.startsWith('bytes=')) {
        const [startStr, endStr] = range.replace('bytes=', '').split('-');
        const start = Number(startStr) || 0;
        const end = endStr ? Math.min(Number(endStr), data.length - 1) : data.length - 1;
        const chunk = data.subarray(start, end + 1);
        res.writeHead(206, {
          'Content-Type': contentType,
          'Accept-Ranges': 'bytes',
          'Content-Range': `bytes ${start}-${end}/${data.length}`,
          'Content-Length': chunk.length,
        });
        res.end(chunk);
        return;
      }
      res.writeHead(200, {
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
        'Content-Length': data.length,
      });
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

async function verifyMissingMediaAndRecovery(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const pageErrors = [];
  const mediaResponsesDuringRecovery = [];
  let inRecoveryPhase = false;

  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (inRecoveryPhase && res.url().includes('/video/')) {
      mediaResponsesDuringRecovery.push({
        url: res.url().replace(baseUrl, ''),
        status: res.status(),
      });
    }
  });

  try {
    // Simulate missing media assets (404)
    await page.route('**/video/*', (route) => {
      route.fulfill({
        status: 404,
        contentType: 'text/plain',
        body: 'Simulated missing media asset',
      });
    });

    await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });

    // Wait for fallback display to become visible
    await page.waitForFunction(() => {
      const fb = document.querySelector('.media-fallback');
      return fb && !fb.hidden && getComputedStyle(fb).display !== 'none';
    });

    const fallbackState = await page.evaluate(() => {
      const player = document.querySelector('.player');
      const video = document.querySelector('video');
      const fb = document.querySelector('.media-fallback');
      const msg = document.querySelector('.media-fallback-message');
      const retryBtn = document.querySelector('button.retry-media');
      const fbLink = document.querySelector('a.media-fallback-link');
      const creditPara = document.querySelector('body > p');
      const creditLink = creditPara?.querySelector('a');
      const controlButtons = [...document.querySelectorAll('.controls button')].map((b) => b.className);
      const inlineVideoFallbackLink = video.querySelector('a')?.getAttribute('href') || null;
      const customPlayerScriptTag = Boolean(document.querySelector('script[src="custom-player.js"]'));

      return {
        videoReadyState: video.readyState,
        videoNetworkState: video.networkState,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        fallbackHidden: fb.hidden,
        fallbackRole: fb.getAttribute('role'),
        fallbackMessage: msg.textContent.trim(),
        retryDisabled: retryBtn.disabled,
        retryVisible: retryBtn.getBoundingClientRect().width > 0 && retryBtn.getBoundingClientRect().height > 0,
        fbLinkHref: fbLink.getAttribute('href'),
        creditLinkHref: creditLink?.getAttribute('href'),
        inlineVideoFallbackLink,
        controlButtons,
        customPlayerScriptTag,
        playerRect: player.getBoundingClientRect().toJSON(),
        creditRect: creditPara.getBoundingClientRect().toJSON(),
      };
    });

    // Assert teaching purpose anchors remain intact
    assert.deepEqual(fallbackState.controlButtons, ['play', 'stop', 'rwd', 'fwd']);
    assert.equal(fallbackState.customPlayerScriptTag, true, 'custom-player.js script tag should remain intact');
    assert.equal(fallbackState.creditLinkHref, 'https://studio.blender.org/films/sintel/');
    assert.equal(fallbackState.inlineVideoFallbackLink, 'video/sintel-short.mp4');

    // Assert fallback state
    assert.equal(fallbackState.videoReadyState, 0);
    assert.equal(fallbackState.videoNetworkState, 3, 'Expected NETWORK_NO_SOURCE (3) on failed sources');
    assert.equal(fallbackState.fallbackHidden, false);
    assert.equal(fallbackState.fallbackRole, 'alert');
    assert.match(fallbackState.fallbackMessage, /unable to load video/i);
    assert.equal(fallbackState.retryDisabled, false);
    assert.equal(fallbackState.retryVisible, true);
    assert.equal(fallbackState.fbLinkHref, 'video/sintel-short.mp4');
    assert.equal(
      fallbackState.playerRect.bottom <= fallbackState.creditRect.top + 1,
      true,
      'Fallback player container should not overlap copyright paragraph'
    );

    await page.screenshot({ path: path.join(WORK_DIR, 'fallback-missing-media.png') });

    // Click Retry while media still fails: fallback must remain visible and retry re-enabled
    await page.click('button.retry-media');
    await page.waitForFunction(() => {
      const fb = document.querySelector('.media-fallback');
      const btn = document.querySelector('button.retry-media');
      return fb && !fb.hidden && btn && !btn.disabled;
    });

    // Restore valid local media fixture and trigger recovery
    inRecoveryPhase = true;
    await page.unroute('**/video/*');
    await page.click('button.retry-media');

    await page.waitForFunction(() => {
      const video = document.querySelector('video');
      const fb = document.querySelector('.media-fallback');
      return video && video.readyState >= 2 && video.videoWidth > 0 && fb && fb.hidden;
    });

    const recoveredState = await page.evaluate(() => {
      const video = document.querySelector('video');
      const fb = document.querySelector('.media-fallback');
      return {
        videoReadyState: video.readyState,
        videoNetworkState: video.networkState,
        videoError: video.error ? video.error.code : null,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        videoCurrentSrc: video.currentSrc,
        fallbackHidden: fb.hidden,
        fallbackDisplay: getComputedStyle(fb).display,
        hasMediaErrorClass: document.querySelector('.player').classList.contains('has-media-error'),
      };
    });

    assert.equal(recoveredState.videoReadyState >= 2, true, 'Recovered video readyState should be >= 2');
    assert.equal(recoveredState.videoError, null, 'Recovered video should have no error');
    assert.equal(recoveredState.videoWidth, 720);
    assert.equal(recoveredState.videoHeight, 306);
    assert.equal(recoveredState.fallbackHidden, true);
    assert.equal(recoveredState.fallbackDisplay, 'none');
    assert.equal(recoveredState.hasMediaErrorClass, false);
    assert.equal(
      mediaResponsesDuringRecovery.some((r) => r.status >= 200 && r.status < 300),
      true,
      'Expected successful local media response during recovery'
    );
    assert.deepEqual(pageErrors, [], `Unexpected pageerrors: ${pageErrors.join('; ')}`);

    await page.screenshot({ path: path.join(WORK_DIR, 'recovered-media.png') });

    return {
      scenario: 'missing-media-404-and-recovery',
      passed: true,
      pageErrors,
      fallbackState,
      recoveredState,
      mediaResponsesDuringRecovery,
    };
  } finally {
    await context.close();
  }
}

async function verifyEmptyMediaPayloadAndRecovery(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  try {
    // Simulate empty 0-byte media response
    await page.route('**/video/*', (route) => {
      route.fulfill({
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
        contentType: 'video/mp4',
        body: Buffer.alloc(0),
      });
    });

    await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });

    await page.waitForFunction(() => {
      const fb = document.querySelector('.media-fallback');
      return fb && !fb.hidden && getComputedStyle(fb).display !== 'none';
    });

    const emptyFallback = await page.evaluate(() => ({
      readyState: document.querySelector('video').readyState,
      networkState: document.querySelector('video').networkState,
      fallbackHidden: document.querySelector('.media-fallback').hidden,
    }));
    assert.equal(emptyFallback.readyState, 0);
    assert.equal(emptyFallback.fallbackHidden, false);

    // Restore valid local media and recover
    await page.unroute('**/video/*');
    await page.click('button.retry-media');

    await page.waitForFunction(() => {
      const video = document.querySelector('video');
      const fb = document.querySelector('.media-fallback');
      return video && video.readyState >= 2 && video.videoWidth > 0 && fb && fb.hidden;
    });

    const emptyRecovered = await page.evaluate(() => ({
      readyState: document.querySelector('video').readyState,
      videoWidth: document.querySelector('video').videoWidth,
      videoHeight: document.querySelector('video').videoHeight,
      fallbackHidden: document.querySelector('.media-fallback').hidden,
    }));
    assert.equal(emptyRecovered.readyState >= 2, true);
    assert.equal(emptyRecovered.videoWidth, 720);
    assert.equal(emptyRecovered.videoHeight, 306);
    assert.equal(emptyRecovered.fallbackHidden, true);
    assert.deepEqual(pageErrors, [], `Unexpected pageerrors: ${pageErrors.join('; ')}`);

    return {
      scenario: 'empty-media-payload-and-recovery',
      passed: true,
      pageErrors,
      emptyFallback,
      emptyRecovered,
    };
  } finally {
    await context.close();
  }
}

async function verifyNormalLoad(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  try {
    await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => {
      const video = document.querySelector('video');
      return video && video.readyState >= 2 && video.videoWidth > 0;
    });

    const normalState = await page.evaluate(() => {
      const video = document.querySelector('video');
      const fb = document.querySelector('.media-fallback');
      return {
        videoReadyState: video.readyState,
        videoNetworkState: video.networkState,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        fallbackHidden: fb.hidden,
        fallbackDisplay: getComputedStyle(fb).display,
      };
    });

    assert.equal(normalState.videoWidth, 720);
    assert.equal(normalState.videoHeight, 306);
    assert.equal(normalState.fallbackHidden, true);
    assert.equal(normalState.fallbackDisplay, 'none');
    assert.deepEqual(pageErrors, [], `Unexpected pageerrors: ${pageErrors.join('; ')}`);

    return {
      scenario: 'normal-healthy-load',
      passed: true,
      pageErrors,
      normalState,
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
    const missingMediaResult = await verifyMissingMediaAndRecovery(browser, baseUrl);
    const emptyMediaResult = await verifyEmptyMediaPayloadAndRecovery(browser, baseUrl);
    const normalLoadResult = await verifyNormalLoad(browser, baseUrl);

    const summary = {
      verifiedAt: new Date().toISOString(),
      target: 'javascript/apis/video-audio/start/index.html',
      results: {
        missingMediaAndRecovery: missingMediaResult,
        emptyMediaPayloadAndRecovery: emptyMediaResult,
        normalHealthyLoad: normalLoadResult,
      },
    };
    await fs.writeFile(path.join(WORK_DIR, 'after-results.json'), JSON.stringify(summary, null, 2));
    console.log('PASS: R18-T053 media fallback and recovery checks passed');
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
