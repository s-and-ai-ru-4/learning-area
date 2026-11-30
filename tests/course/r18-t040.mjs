// R18-T040 regression test: verify custom media controls & distinguish broken fixture mutation
// Run from the repo root:  node tests/course/r18-t040.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PAGE_PATH = '/accessibility/multimedia/custom-controls-OOJS/index.html';
const MAIN_JS_PATH = path.join(ROOT, 'accessibility/multimedia/custom-controls-OOJS/main.js');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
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
      const stat = await fs.stat(filePath);
      const ext = path.extname(filePath);
      const type = MIME[ext] || 'application/octet-stream';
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
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length, 'Accept-Ranges': 'bytes' });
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

async function verifyPlayerPage(browser, base, label, mutatedMainJs = null) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 800 } });
  const pageErrors = [];
  const consoleErrors = [];

  try {
    if (mutatedMainJs !== null) {
      await context.route('**/accessibility/multimedia/custom-controls-OOJS/main.js', (route) =>
        route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: mutatedMainJs })
      );
    }

    const page = await context.newPage();
    page.on('pageerror', (err) => {
      pageErrors.push(err);
      console.error(`${label} pageerror:`, err.message);
    });
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const url = msg.location().url || '';
      if (url.endsWith('/favicon.ico')) return;
      consoleErrors.push(msg.text());
    });

    await page.goto(base + PAGE_PATH, { waitUntil: 'load' });

    // Assert rendered DOM, fallback links, and computed layout
    const domState = await page.evaluate(() => {
      const sections = [...document.querySelectorAll('.player')];
      return sections.map((sec) => {
        const media = sec.querySelector('audio, video');
        const link = media?.querySelector('a');
        const controls = sec.querySelector('.controls');
        const buttons = [...sec.querySelectorAll('.controls button')];
        const time = sec.querySelector('.controls .time');
        return {
          tag: media?.tagName.toLowerCase(),
          hasNativeControls: media?.hasAttribute('controls'),
          linkHref: link?.getAttribute('href'),
          linkText: link?.textContent.trim(),
          playerWidth: getComputedStyle(sec).width,
          controlsHeight: controls ? getComputedStyle(controls).height : null,
          buttonLabels: buttons.map((b) => b.textContent.trim()),
          buttonBoxesOk: buttons.every((b) => {
            const r = b.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          }),
          timeText: time?.textContent.trim(),
        };
      });
    });

    assert.equal(domState.length, 2, `${label}: expected 2 .player sections`);
    assert.equal(domState[0].tag, 'audio', `${label}: 1st player is audio`);
    assert.equal(domState[1].tag, 'video', `${label}: 2nd player is video`);
    assert.equal(domState[0].linkHref, '../viper.mp3', `${label}: audio fallback link`);
    assert.equal(domState[1].linkHref, '../rabbit320.mp4', `${label}: video fallback link`);

    for (const p of domState) {
      assert.equal(p.hasNativeControls, false, `${label} ${p.tag}: native controls removed`);
      assert.equal(p.playerWidth, '480px', `${label} ${p.tag}: player width 480px`);
      assert.equal(p.controlsHeight, '36px', `${label} ${p.tag}: controls height 36px`);
      assert.deepEqual(p.buttonLabels, ['Play', 'Stop', 'Rwd', 'Fwd'], `${label} ${p.tag}: expected buttons`);
      assert.equal(p.buttonBoxesOk, true, `${label} ${p.tag}: all buttons visible`);
      assert.equal(p.timeText, '00:00', `${label} ${p.tag}: initial time 00:00`);
    }

    // Exercise Play -> Pause -> Stop event effects on both players
    for (let i = 0; i < 2; i++) {
      const playerSec = page.locator('.player').nth(i);
      const playPause = playerSec.locator('.playpause');
      const stopBtn = playerSec.locator('.stop');

      await playPause.click();
      assert.equal(
        (await playPause.textContent()).trim(),
        'Pause',
        `${label} player ${i}: Play click must switch label to Pause`
      );

      await page.waitForTimeout(150);
      await stopBtn.click();
      assert.equal(
        (await playPause.textContent()).trim(),
        'Play',
        `${label} player ${i}: Stop click must restore label to Play`
      );
      const stopped = await playerSec.locator('audio, video').evaluate((m) => ({
        paused: m.paused,
        currentTime: m.currentTime,
      }));
      assert.equal(stopped.paused, true, `${label} player ${i}: Stop pauses media`);
      assert.equal(stopped.currentTime, 0, `${label} player ${i}: Stop resets currentTime`);
    }

    assert.equal(pageErrors.length, 0, `${label}: unexpected pageerror`);
    assert.deepEqual(consoleErrors, [], `${label}: unexpected console errors`);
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

  // 1. Real unmodified page must pass
  await verifyPlayerPage(browser, base, 'correct page');
  console.log('correct page: ok');

  // 2. Deliberately break playPauseBtn.onclick in a temporary in-memory fixture
  const realMain = await fs.readFile(MAIN_JS_PATH, 'utf8');
  const brokenMain = realMain.replace(
    'this.playPauseBtn.onclick = function() {',
    'this.playPauseBtn.dataset.brokenBinding = "true"; const _disabled = function() {'
  );
  assert.notEqual(brokenMain, realMain, 'fixture mutation must modify main.js target');

  let caughtFailure = null;
  try {
    await verifyPlayerPage(browser, base, 'broken fixture', brokenMain);
  } catch (err) {
    caughtFailure = err;
  }
  assert.ok(caughtFailure instanceof assert.AssertionError, 'broken fixture must fail with AssertionError');
  assert.ok(
    caughtFailure.message.includes('Play click must switch label to Pause'),
    `expected Play/Pause assertion failure, got: ${caughtFailure.message}`
  );
  console.log('broken fixture (expected failure caught): ok');

  console.log('PASS r18-t040');
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await browser?.close();
  server?.close();
}
