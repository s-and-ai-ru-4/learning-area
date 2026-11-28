import { run, assert } from './harness.mjs';

await run('R18-T038', async ({ fresh, url }) => {
  const assessment = await fresh();
  await assessment.addInitScript(() => {
    let state = 42;
    Math.random = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296);
    window.requestAnimationFrame = () => 0; // Inspect one deterministic rendered frame.
  });
  const original = await assessment.newPage();
  let originalState;
  try {
    await original.goto(`${url}/javascript/oojs/assessment/index.html`);
    originalState = await original.evaluate(() => ({
      inputs: document.querySelectorAll('input, textarea').length,
      canvas: { width: document.querySelector('canvas').width, height: document.querySelector('canvas').height },
      paragraph: document.querySelector('p').textContent
    }));
    assert.deepEqual(originalState, { inputs: 0, canvas: { width: 1280, height: 800 }, paragraph: 'Ball count: 25' });
    assert.equal(await original.locator('canvas').isVisible(), true);
    assert.equal(await original.locator('canvas').evaluate(node => getComputedStyle(node).width), '1280px');
  } finally { await assessment.close(); }

  const context = await fresh();
  const imageRequests = [];
  context.on('request', request => {
    if (request.resourceType() === 'image') imageRequests.push(request.url());
  });
  await context.addInitScript(() => { window.__injected = false; });
  const page = await context.newPage();
  const payload = '<img src=x onerror="window.__injected = true">';
  const labels = ['Blue ball', payload, 'Green ball', ''];
  const outputs = [];
  try {
    await page.goto(`${url}/javascript/oojs/assessment/text-rendering.html`);
    assert.equal(await page.getByLabel('Ball label (plain text)').inputValue(), 'Blue ball');
    for (const label of labels) {
      await page.getByLabel('Ball label (plain text)').fill(label);
      await page.getByRole('button', { name: 'Show label' }).click();
      assert.equal(await page.locator('#rendered-text').textContent(), label);
      assert.equal(await page.locator('#rendered-text > *').count(), 0);
      assert.equal(await page.locator('img').count(), 0);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.equal(await page.evaluate(() => window.__injected), false);
      if (label) {
        assert.equal(await page.locator('#rendered-text').isVisible(), true);
        assert.equal(await page.locator('#rendered-text').evaluate(node => getComputedStyle(node).whiteSpace), 'pre-wrap');
      }
      outputs.push(label);
    }
    assert.deepEqual(imageRequests, []);
    return { originalState, payload, outputs, injectedElements: 0, executedHandlers: 0, imageRequests };
  } finally { await context.close(); }
});
