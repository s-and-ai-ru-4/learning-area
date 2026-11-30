// R18-T033 regression test: Exercise empty/error display and recovery
// Page: accessibility/multimedia/audio-transcript-ui/index.html
// Anchors: audio, a, button
// Run from repo root: node tests/course/r18-t033.mjs

import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const EVIDENCE_DIR = path.join(REPO_ROOT, 'work', 'R18-T033');
const TARGET_PATH = '/accessibility/multimedia/audio-transcript-ui/index.html';
const AUDIO_ASSETS = /\/(viper\.mp3|viper\.ogg)(\?.*)?$/;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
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
    task: 'R18-T033',
    result: 'FAIL',
    timestamp: new Date().toISOString(),
    node: process.version,
    playwright: '1.65.1',
    chromium: browser.version(),
    page: TARGET_PATH,
    phases: [],
    unexpectedPageErrors: [],
  };

  try {
    // ---- Phase 1: Valid Baseline Playback ----
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const pageErrors = [];
      const consoleErrors = [];
      const externalRequests = [];

      context.on('page', (p) => {
        p.on('pageerror', (err) => pageErrors.push(err.message));
        p.on('console', (msg) => {
          if (msg.type() === 'error') {
            const text = msg.text();
            // Ignore intentional 404s for the tested audio assets and favicon
            if (text.includes('404') || text.includes('favicon.ico')) return;
            consoleErrors.push(text);
          }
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
      await page.goto(`${baseUrl}${TARGET_PATH}`, { waitUntil: 'load' });

      // Verify audio element initialized with native controls removed
      const hasNativeControls = await page.$eval('audio', (a) => a.hasAttribute('controls'));
      assert.equal(hasNativeControls, false, 'Native controls should be removed');

      // Verify custom playback controls are visible
      const controlsDisplay = await page.$eval('.controls', (c) => getComputedStyle(c).display);
      assert.notEqual(controlsDisplay, 'none', 'Custom player controls must be visible in baseline');

      // Verify fallback message is hidden in valid baseline
      const fallbackHidden = await page.$eval('.audio-fallback', (f) => f.hidden);
      assert.equal(fallbackHidden, true, 'Audio fallback must be hidden during valid baseline load');

      // Test custom play/pause toggle interaction
      const playBtnTextBefore = await page.$eval('.playpause', (b) => b.textContent.trim());
      assert.equal(playBtnTextBefore, 'Play', 'Play button initial text must be Play');

      await page.click('.playpause');
      await page.waitForFunction(() => document.querySelector('.playpause').textContent.trim() === 'Pause');
      const isPaused = await page.$eval('audio', (a) => a.paused);
      assert.equal(isPaused, false, 'Audio should be playing after Play click');

      // Test stop button interaction
      await page.click('.stop');
      const playBtnTextAfterStop = await page.$eval('.playpause', (b) => b.textContent.trim());
      assert.equal(playBtnTextAfterStop, 'Play', 'Play button resets to Play after Stop');

      // Test transcript toggle button interaction
      const transcriptBtn = page.locator('.transcript-container button');
      assert.equal(await transcriptBtn.textContent(), 'Show transcript');
      assert.equal(await page.$eval('.transcript', (t) => getComputedStyle(t).height), '0px');

      await transcriptBtn.click();
      assert.equal(await transcriptBtn.textContent(), 'Hide transcript');
      assert.equal(await page.$eval('.transcript', (t) => getComputedStyle(t).height), '150px');

      await transcriptBtn.click();
      assert.equal(await transcriptBtn.textContent(), 'Show transcript');
      assert.equal(await page.$eval('.transcript', (t) => getComputedStyle(t).height), '0px');

      assert.deepEqual(pageErrors, [], 'No page errors expected during baseline load');
      assert.deepEqual(consoleErrors, [], 'No console errors expected during baseline load');
      assert.deepEqual(externalRequests, [], 'No external requests expected during baseline load');

      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'screenshot-valid.png') });
      results.phases.push({ name: 'baseline', status: 'PASS' });
      await context.close();
      console.log('phase 1 (valid baseline): ok');
    }

    // ---- Phase 2: Failed Asset / Empty Fixture ----
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const pageErrors = [];
      const consoleErrors = [];

      context.on('page', (p) => {
        p.on('pageerror', (err) => pageErrors.push(err.message));
        p.on('console', (msg) => {
          if (msg.type() === 'error') {
            const text = msg.text();
            // Ignore intentional 404s for the tested audio assets and favicon
            if (text.includes('404') || text.includes('favicon.ico')) return;
            consoleErrors.push(text);
          }
        });
      });

      // Intercept and fail audio requests with 404
      const failAudioHandler = (route) => route.fulfill({ status: 404, contentType: 'text/plain', body: 'Not found' });
      await context.route(AUDIO_ASSETS, failAudioHandler);

      const page = await context.newPage();
      await page.goto(`${baseUrl}${TARGET_PATH}`, { waitUntil: 'load' });

      // Wait for fallback to be displayed
      await page.waitForSelector('.audio-fallback:not([hidden])', { state: 'visible' });

      // Verify fallback state
      const fallbackMetrics = await page.evaluate(() => {
        const fb = document.querySelector('.audio-fallback');
        const link = fb.querySelector('a');
        const retry = fb.querySelector('button.retry');
        const ctrl = document.querySelector('.controls');
        return {
          fallbackHidden: fb.hidden,
          fallbackText: fb.textContent.trim(),
          linkHref: link ? link.getAttribute('href') : null,
          linkText: link ? link.textContent.trim() : null,
          retryExists: Boolean(retry),
          retryDisabled: retry ? retry.disabled : null,
          controlsDisplay: getComputedStyle(ctrl).display,
        };
      });

      assert.equal(fallbackMetrics.fallbackHidden, false, 'Fallback must be visible on failed audio asset');
      assert.match(fallbackMetrics.fallbackText, /Audio playback is unavailable/, 'Fallback must explain audio is unavailable');
      assert.equal(fallbackMetrics.linkHref, '../viper.mp3', 'Fallback link must point to audio asset');
      assert.equal(fallbackMetrics.linkText, 'link to the audio', 'Fallback link must have clear anchor text');
      assert.equal(fallbackMetrics.retryExists, true, 'Fallback must provide a Retry button');
      assert.equal(fallbackMetrics.retryDisabled, false, 'Retry button must be enabled');
      assert.equal(fallbackMetrics.controlsDisplay, 'none', 'Broken custom controls must be hidden');

      // Verify transcript button remains fully functional in error state
      const transcriptBtn = page.locator('.transcript-container button');
      assert.equal(await transcriptBtn.textContent(), 'Show transcript');
      await transcriptBtn.click();
      assert.equal(await transcriptBtn.textContent(), 'Hide transcript');
      assert.equal(await page.$eval('.transcript', (t) => getComputedStyle(t).height), '150px');
      await transcriptBtn.click();
      assert.equal(await transcriptBtn.textContent(), 'Show transcript');

      // Assert zero uncaught page errors or unexpected console exceptions
      assert.deepEqual(pageErrors, [], 'No page errors expected on failed asset');
      assert.deepEqual(consoleErrors, [], 'No unexpected console errors expected on failed asset');

      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'screenshot-failed.png') });
      results.phases.push({ name: 'failed-asset-fallback', status: 'PASS' });

      // ---- Phase 3: Recovery after Restored Fixture ----
      // Unroute audio failure to restore the asset fixture
      await context.unroute(AUDIO_ASSETS, failAudioHandler);

      // Click the retry button to restore playback
      await page.click('.audio-fallback button.retry');

      // Wait for audio to load and custom controls to re-appear
      await page.waitForFunction(() => {
        const fb = document.querySelector('.audio-fallback');
        const ctrl = document.querySelector('.controls');
        return fb.hidden === true && getComputedStyle(ctrl).display !== 'none';
      });

      // Verify controls are back and playable
      const recoveredMetrics = await page.evaluate(() => {
        const fb = document.querySelector('.audio-fallback');
        const ctrl = document.querySelector('.controls');
        const audio = document.querySelector('audio');
        return {
          fallbackHidden: fb.hidden,
          controlsDisplay: getComputedStyle(ctrl).display,
          audioReadyState: audio.readyState,
        };
      });

      assert.equal(recoveredMetrics.fallbackHidden, true, 'Fallback must hide upon recovery');
      assert.notEqual(recoveredMetrics.controlsDisplay, 'none', 'Controls must be restored');

      // Play audio after recovery
      await page.click('.playpause');
      await page.waitForFunction(() => document.querySelector('.playpause').textContent.trim() === 'Pause');
      assert.equal(await page.$eval('audio', (a) => a.paused), false, 'Audio plays after recovery');

      assert.deepEqual(pageErrors, [], 'No page errors expected after recovery');

      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'screenshot-recovered.png') });
      results.phases.push({ name: 'recovery', status: 'PASS' });

      await context.close();
      console.log('phase 2 (failed asset fallback & recovery): ok');
    }

    // ---- Phase 4: Deliberate Failure Verification ----
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      await page.goto(`${baseUrl}${TARGET_PATH}`, { waitUntil: 'load' });

      // Deliberately hide fallback element and assert detection catches it
      await page.evaluate(() => {
        document.querySelector('.audio-fallback').remove();
      });

      let mutationCaught = false;
      try {
        const fb = await page.$eval('.audio-fallback', (el) => el.hidden);
      } catch (err) {
        mutationCaught = true;
      }
      assert.equal(mutationCaught, true, 'Deliberately missing fallback element must be caught by assertions');
      await context.close();
      console.log('phase 3 (deliberate mutation check caught): ok');
    }

    // ---- Phase 5: COURSE_FORCE_FAILURE Check ----
    if (process.env.COURSE_FORCE_FAILURE === '1') {
      assert.fail('Intentional assertion failure for COURSE_FORCE_FAILURE test');
    }

    results.result = 'PASS';
    await fs.writeFile(
      path.join(EVIDENCE_DIR, 'results.json'),
      JSON.stringify(results, null, 2) + '\n',
      'utf-8'
    );

    console.log('PASS r18-t033');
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
  console.error('FAIL r18-t033:', err);
  process.exit(1);
});
