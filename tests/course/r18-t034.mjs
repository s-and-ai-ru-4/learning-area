import { run, assert } from './harness.mjs';

await run('R18-T034', async ({ fresh, url }) => {
  const context = await fresh();
  await context.route('https://apis.google.com/js/client.js', route => route.fulfill({
    contentType: 'text/javascript', body: `
      window.fixture = { queries: [], keys: [], loads: 0, created: 0, destroyed: 0,
        active: new Set(), timers: new Set(), listeners: new Set() };
      window.gapi = { client: {
        load(api, version, done) { fixture.loads++; done(); },
        setApiKey(key) { fixture.keys.push(key); },
        youtube: { search: { list(options) {
          fixture.queries.push(options);
          return { execute(done) { done({ items: [
            { id: { videoId: options.q + '-one' } },
            { id: { videoId: options.q + '-two' } }
          ] }); } };
        } } }
      } };
    `
  }));
  await context.route('https://www.youtube.com/iframe_api', route => route.fulfill({
    contentType: 'text/javascript', body: `
      window.YT = { Player: class {
        constructor(id, options) {
          this.id = id;
          this.a = document.getElementById(id);
          this.a.dataset.videoId = options.videoId;
          this.a.style.width = options.width + 'px';
          this.a.style.height = options.height + 'px';
          this.listener = () => {};
          window.addEventListener('message', this.listener);
          fixture.listeners.add(this.listener);
          this.timer = setInterval(() => {}, 60000);
          fixture.timers.add(this.timer);
          fixture.active.add(this);
          fixture.created++;
          queueMicrotask(() => options.events.onReady({ target: this }));
        }
        getDuration() { return 60; }
        destroy() {
          if (!fixture.active.delete(this)) return;
          clearInterval(this.timer);
          fixture.timers.delete(this.timer);
          window.removeEventListener('message', this.listener);
          fixture.listeners.delete(this.listener);
          this.a.remove();
          fixture.destroyed++;
        }
      } };
    `
  }));
  const page = await context.newPage();
  try {
    await page.goto(`${url}/javascript/apis/third-party-apis/youtube/index.html`);
    await page.evaluate(() => onClientLoad());
    for (const term of ['cats', 'dogs']) {
      await page.locator('#search').fill(term);
      await page.getByRole('button', { name: 'Submit search' }).click();
      assert.equal(await page.locator('section > div').count(), 2);
      assert.deepEqual(await page.locator('section > div').evaluateAll(nodes => nodes.map(n => n.dataset.videoId)),
        [`${term}-one`, `${term}-two`]);
      const state = await page.evaluate(() => ({ active: fixture.active.size,
        timers: fixture.timers.size, listeners: fixture.listeners.size }));
      assert.deepEqual(state, { active: 2, timers: 2, listeners: 2 },
        'Replacing search results must destroy the previous players');
      assert.equal(await page.locator('#vid0').evaluate(node => getComputedStyle(node).width), '480px');
    }
    const requests = await page.evaluate(() => fixture.queries);
    assert.deepEqual(requests, ['cats', 'dogs'].map(q => ({ part: 'snippet', maxResults: 10, q })),
      'Repeated API initialization must keep exactly one submit handler');
    assert.equal(await page.evaluate(() => fixture.loads), 2);
    await page.evaluate(() => onSearchResponse({ items: [] }));
    const cleanup = await page.evaluate(() => ({ active: fixture.active.size, timers: fixture.timers.size,
      listeners: fixture.listeners.size, created: fixture.created, destroyed: fixture.destroyed }));
    assert.deepEqual(cleanup, { active: 0, timers: 0, listeners: 0, created: 4, destroyed: 4 });
    assert.equal(await page.locator('section > *').count(), 0);
    return { initializationCalls: 2, requests, resultNodesPerSearch: 2, playerWidth: '480px', cleanup };
  } finally {
    // Also release fixture resources when an assertion fails on the baseline.
    await page.evaluate(() => [...(window.fixture?.active || [])].forEach(player => player.destroy()));
    await context.close();
  }
});
