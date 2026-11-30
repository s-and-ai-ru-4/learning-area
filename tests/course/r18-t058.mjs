import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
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
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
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
  const { server, baseUrl } = await startStaticServer(REPO_ROOT);
  const browser = await chromium.launch({ headless: true });

  try {
    // Phase 1: Baseline check on index.html (audio, a, video, and OOJS custom controls)
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      const pageErrors = [];
      const consoleErrors = [];

      page.on('pageerror', (err) => pageErrors.push(err.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });

      await page.goto(`${baseUrl}/accessibility/multimedia/custom-controls-OOJS/index.html`, {
        waitUntil: 'domcontentloaded',
      });

      const baseline = await page.evaluate(() => {
        const audio = document.querySelector('audio');
        const video = document.querySelector('video');
        const fallbackLinks = Array.from(document.querySelectorAll('audio a, video a')).map((a) => a.getAttribute('href'));
        const controlBars = document.querySelectorAll('.controls');
        const firstBarButtons = Array.from(controlBars[0]?.querySelectorAll('button') || []).map((b) => b.textContent);
        const firstBarTime = controlBars[0]?.querySelector('.time')?.textContent;
        return {
          hasAudio: Boolean(audio),
          hasVideo: Boolean(video),
          audioHasNativeControls: audio?.hasAttribute('controls'),
          videoHasNativeControls: video?.hasAttribute('controls'),
          fallbackLinks,
          controlBarCount: controlBars.length,
          firstBarButtons,
          firstBarTime,
        };
      });

      assert.equal(baseline.hasAudio, true);
      assert.equal(baseline.hasVideo, true);
      assert.equal(baseline.audioHasNativeControls, false, 'main.js removes native controls');
      assert.equal(baseline.videoHasNativeControls, false, 'main.js removes native controls');
      assert.deepEqual(baseline.fallbackLinks, ['../viper.mp3', '../rabbit320.mp4']);
      assert.equal(baseline.controlBarCount, 2);
      assert.deepEqual(baseline.firstBarButtons, ['Play', 'Stop', 'Rwd', 'Fwd']);
      assert.equal(baseline.firstBarTime, '00:00');
      assert.deepEqual(pageErrors, [], 'No page errors expected on index.html');
      assert.deepEqual(consoleErrors, [], 'No console errors expected on index.html');

      await context.close();
      console.log('phase 1 (index.html baseline & controls): ok');
    }

    // Phase 2: Safe text rendering on isolated text-preview.html companion
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.goto(`${baseUrl}/accessibility/multimedia/custom-controls-OOJS/text-preview.html`, {
        waitUntil: 'networkidle',
      });

      const payload = '<img src=x onerror="window.__xssTriggered=true"> & <b>bold</b>';
      await page.fill('#track-input', payload);
      await page.click('button[type="submit"]');

      const result = await page.evaluate(() => {
        const output = document.getElementById('track-output');
        return {
          textContent: output.textContent,
          childElementCount: output.childElementCount,
          injectedImgs: output.querySelectorAll('img').length,
          injectedBolds: output.querySelectorAll('b').length,
          xssTriggered: Boolean(window.__xssTriggered),
          box: output.getBoundingClientRect().toJSON(),
        };
      });

      assert.equal(result.textContent, payload);
      assert.equal(result.childElementCount, 0, 'Payload must not create any child DOM elements');
      assert.equal(result.injectedImgs, 0);
      assert.equal(result.injectedBolds, 0);
      assert.equal(result.xssTriggered, false, 'Payload must not execute any event handler');
      assert.ok(result.box.width > 0 && result.box.height > 0, 'Output must be visibly rendered');
      assert.deepEqual(pageErrors, [], 'No page errors expected on text-preview.html');

      await context.close();
      console.log('phase 2 (safe text rendering companion): ok');
    }

    console.log('PASS r18-t058');
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((err) => {
  console.error('FAIL r18-t058:', err);
  process.exit(1);
});
