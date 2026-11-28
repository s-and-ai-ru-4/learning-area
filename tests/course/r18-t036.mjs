import { run, assert } from './harness.mjs';

await run('R18-T036', async ({ fresh, url }) => {
  const observations = [];
  for (const support of ['native', 'missing-api', 'unsupported-codec']) {
    const context = await fresh();
    if (support !== 'native') {
      await context.addInitScript(mode => {
        Object.defineProperty(HTMLMediaElement.prototype, 'canPlayType', {
          configurable: true, value: mode === 'missing-api' ? undefined : () => ''
        });
      }, support);
      // Do not let Chromium's real decoder silently play behind the capability stub.
      await context.route('**/rabbit320.webm', route => route.fulfill({ status: 415, body: '' }));
    }
    const page = await context.newPage();
    try {
      await page.goto(`${url}/html/multimedia-and-embedding/video-and-audio-content/simple-video.html`);
      assert.equal(await page.locator('h1').textContent(), 'Below is a simple video example');
      if (support === 'native') {
        await page.waitForFunction(() => document.querySelector('video').readyState >= 2);
        const native = await page.locator('video').evaluate(async video => {
          video.muted = true;
          await video.play();
          return { controls: video.controls, duration: video.duration,
            width: video.videoWidth, height: video.videoHeight,
            capability: video.canPlayType('video/webm'), paused: video.paused };
        });
        assert.equal(native.controls, true);
        assert.ok(native.duration > 0 && Number.isFinite(native.duration));
        assert.equal(native.width, 320);
        assert.ok(native.height > 0);
        assert.ok(['probably', 'maybe'].includes(native.capability));
        assert.equal(native.paused, false);
        await page.waitForFunction(() => document.querySelector('video').currentTime > 0);
        assert.equal(await page.locator('video').evaluate(video => getComputedStyle(video).display), 'inline');
        assert.equal(await page.getByRole('link', { name: 'link to the video' }).isVisible(), false);
        await page.locator('video').evaluate(video => video.pause());
        observations.push({ support, ...native, playbackAdvanced: true });
      } else {
        const link = page.getByRole('link', { name: 'link to the video' });
        assert.equal(await link.isVisible(), true, `${support}: fallback must be visible`);
        assert.equal(await page.locator('video').count(), 0, 'No unusable media controls');
        assert.equal(await link.getAttribute('href'), 'rabbit320.webm');
        const fallback = await page.locator('body > p').textContent();
        assert.match(fallback, /Your browser doesn't support HTML5 video/);
        assert.equal(await page.locator('body > p').evaluate(node => getComputedStyle(node).display), 'block');
        observations.push({ support, fallback: fallback.trim(), visibleLink: true, videoElements: 0 });
      }
    } finally { await context.close(); }
  }
  const media = await fetch(`${url}/html/multimedia-and-embedding/video-and-audio-content/rabbit320.webm`);
  assert.equal(media.status, 200);
  assert.equal(media.headers.get('content-type'), 'video/webm');
  await media.arrayBuffer();
  return { observations, fallbackDownloadStatus: media.status };
});
