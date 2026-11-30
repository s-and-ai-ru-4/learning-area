// R18-T030 regression test: Catch a plausible UI regression
// Page: accessibility/multimedia/audio-transcript-ui/index.html
// Anchors: audio, a, button
// Run from repo root: node tests/course/r18-t030.mjs

import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const EVIDENCE_DIR = path.join(REPO_ROOT, 'work', 'R18-T030');
const TARGET_PATH = '/accessibility/multimedia/audio-transcript-ui/index.html';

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

function startServer(rootDir) {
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
      const type = MIME_TYPES[ext] || 'application/octet-stream';

      const range = req.headers.range;
      if (range) {
        const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
        const start = Number(startStr);
        const end = endStr ? Number(endStr) : stat.size - 1;
        const fh = await fs.open(filePath, 'r');
        try {
          const buf = Buffer.alloc(end - start + 1);
          await fh.read(buf, 0, buf.length, start);
          res.writeHead(206, {
            'Content-Range': `bytes ${start}-${end}/${stat.size}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': buf.length,
            'Content-Type': type,
          });
          res.end(buf);
        } finally {
          await fh.close();
        }
        return;
      }

      const data = await fs.readFile(filePath);
      res.writeHead(200, {
        'Content-Type': type,
        'Content-Length': data.length,
        'Accept-Ranges': 'bytes',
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

async function verifyAudioTranscriptUI(page, label) {
  // 1. Verify DOM structure and computed styles
  const domState = await page.evaluate(() => {
    const audio = document.querySelector('audio');
    const fallbackLink = document.querySelector('audio a');
    const controls = document.querySelector('.controls');
    const buttons = Array.from(document.querySelectorAll('.controls button')).map((b) => ({
      class: b.className,
      text: b.textContent.trim(),
      width: b.getBoundingClientRect().width,
      height: b.getBoundingClientRect().height,
    }));
    const transcript = document.querySelector('.transcript');
    const transcriptBtn = document.querySelector('.transcript-container button');

    return {
      hasAudio: Boolean(audio),
      hasNativeControls: audio ? audio.hasAttribute('controls') : false,
      fallbackLinkHref: fallbackLink ? fallbackLink.getAttribute('href') : null,
      fallbackLinkText: fallbackLink ? fallbackLink.textContent.trim() : null,
      controlsDisplay: controls ? getComputedStyle(controls).display : null,
      controlsHeight: controls ? getComputedStyle(controls).height : null,
      buttons,
      initialTranscriptHeight: transcript ? getComputedStyle(transcript).height : null,
      initialTranscriptBtnText: transcriptBtn ? transcriptBtn.textContent.trim() : null,
    };
  });

  assert.equal(domState.hasAudio, true, `${label}: audio element must exist`);
  assert.equal(domState.hasNativeControls, false, `${label}: native controls must be removed by main.js`);
  assert.equal(domState.fallbackLinkHref, '../viper.mp3', `${label}: fallback link must point to audio`);
  assert.equal(domState.fallbackLinkText, 'link to the audio', `${label}: fallback link text`);
  assert.notEqual(domState.controlsDisplay, 'none', `${label}: custom controls must be visible`);
  assert.equal(domState.controlsHeight, '36px', `${label}: controls height 36px`);
  assert.equal(domState.buttons.length, 4, `${label}: 4 playback buttons`);
  for (const b of domState.buttons) {
    assert.ok(b.width > 0 && b.height > 0, `${label}: button ${b.text} must have non-zero dimensions`);
  }
  assert.equal(domState.initialTranscriptHeight, '0px', `${label}: initial transcript height 0px`);
  assert.equal(domState.initialTranscriptBtnText, 'Show transcript', `${label}: transcript button initial text`);

  // 2. Exercise Play/Pause button interaction
  const playBtn = page.locator('.playpause');
  assert.equal((await playBtn.textContent()).trim(), 'Play', `${label}: initial play text`);

  await playBtn.click();
  const playLabelAfterClick = (await playBtn.textContent()).trim();
  assert.equal(playLabelAfterClick, 'Pause', `${label}: Play click must switch label to Pause`);

  const audioPlaying = await page.$eval('audio', (a) => !a.paused);
  assert.equal(audioPlaying, true, `${label}: audio must be playing after Play click`);

  // 3. Exercise Stop button interaction
  const stopBtn = page.locator('.stop');
  await stopBtn.click();
  const playLabelAfterStop = (await playBtn.textContent()).trim();
  assert.equal(playLabelAfterStop, 'Play', `${label}: Stop click must restore play label to Play`);
  const audioStopped = await page.$eval('audio', (a) => a.paused && a.currentTime === 0);
  assert.equal(audioStopped, true, `${label}: Stop must pause audio and reset currentTime to 0`);

  // 4. Exercise Transcript expansion and collapse interaction
  const transcriptBtn = page.locator('.transcript-container button');
  await transcriptBtn.click();
  assert.equal(
    (await transcriptBtn.textContent()).trim(),
    'Hide transcript',
    `${label}: click must switch button to Hide transcript`
  );
  assert.equal(
    await page.$eval('.transcript', (t) => getComputedStyle(t).height),
    '150px',
    `${label}: transcript must expand to 150px`
  );

  await transcriptBtn.click();
  assert.equal(
    (await transcriptBtn.textContent()).trim(),
    'Show transcript',
    `${label}: second click must restore button to Show transcript`
  );
  assert.equal(
    await page.$eval('.transcript', (t) => getComputedStyle(t).height),
    '0px',
    `${label}: transcript must collapse to 0px`
  );
}

async function run() {
  await fs.mkdir(EVIDENCE_DIR, { recursive: true });
  const { server, baseUrl } = await startServer(REPO_ROOT);
  const browser = await chromium.launch({ headless: true });

  const results = {
    task: 'R18-T030',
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
    // ---- Phase 1: Real Unmodified Page Execution (Correct State) ----
    {
      const context = await browser.newContext({ viewport: { width: 1000, height: 800 } });
      const pageErrors = [];
      const consoleErrors = [];

      context.on('page', (p) => {
        p.on('pageerror', (err) => pageErrors.push(err.message));
        p.on('console', (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
      });

      const page = await context.newPage();
      await page.goto(`${baseUrl}${TARGET_PATH}`, { waitUntil: 'load' });

      await verifyAudioTranscriptUI(page, 'correct page');

      assert.deepEqual(pageErrors, [], 'No page errors expected on correct page');
      assert.deepEqual(consoleErrors, [], 'No console errors expected on correct page');

      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'screenshot-correct.png') });
      results.phases.push({ name: 'correct-page', status: 'PASS' });
      await context.close();
      console.log('phase 1 (correct page): ok');
    }

    // ---- Phase 2: Deliberate Temporary In-Memory Fixture Mutation ----
    {
      const context = await browser.newContext({ viewport: { width: 1000, height: 800 } });
      const pageErrors = [];
      const consoleErrors = [];

      context.on('page', (p) => {
        p.on('pageerror', (err) => pageErrors.push(err.message));
        p.on('console', (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
      });

      // Deliberately break the playPauseBtn.onclick event binding in a temporary in-memory route
      const realMainJs = await fs.readFile(
        path.join(REPO_ROOT, 'accessibility/multimedia/audio-transcript-ui/main.js'),
        'utf8'
      );
      const brokenMainJs = realMainJs.replace(
        'playPauseBtn.onclick = function() {',
        'playPauseBtn.dataset.brokenBinding = "true"; playPauseBtn.onclick = function() { /* broken event handler */ }; const _disabled = function() {'
      );
      assert.notEqual(brokenMainJs, realMainJs, 'Fixture mutation must alter main.js content');

      await context.route('**/main.js', (route) => {
        route.fulfill({
          status: 200,
          contentType: 'application/javascript; charset=utf-8',
          body: brokenMainJs,
        });
      });

      const page = await context.newPage();
      await page.goto(`${baseUrl}${TARGET_PATH}`, { waitUntil: 'load' });

      let caughtFailure = null;
      try {
        await verifyAudioTranscriptUI(page, 'broken fixture');
      } catch (err) {
        caughtFailure = err;
      }

      assert.ok(
        caughtFailure instanceof assert.AssertionError,
        'Broken fixture must fail verifyAudioTranscriptUI with AssertionError'
      );
      assert.ok(
        caughtFailure.message.includes('Play click must switch label to Pause'),
        `Expected Play click assertion failure, got: ${caughtFailure.message}`
      );

      await page.screenshot({ path: path.join(EVIDENCE_DIR, 'screenshot-mutated.png') });
      results.phases.push({
        name: 'broken-fixture-caught',
        status: 'PASS',
        caughtError: caughtFailure.message,
      });

      await context.close();
      console.log('phase 2 (broken fixture caught): ok');
    }

    // ---- Phase 3: COURSE_FORCE_FAILURE Check ----
    if (process.env.COURSE_FORCE_FAILURE === '1') {
      assert.fail('Intentional assertion failure for COURSE_FORCE_FAILURE test');
    }

    results.result = 'PASS';
    await fs.writeFile(
      path.join(EVIDENCE_DIR, 'results.json'),
      JSON.stringify(results, null, 2) + '\n',
      'utf-8'
    );

    console.log('PASS r18-t030');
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
  console.error('FAIL r18-t030:', err);
  process.exit(1);
});
