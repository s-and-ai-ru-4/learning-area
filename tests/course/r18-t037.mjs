import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { run, assert } from './harness.mjs';

await run('R18-T037', async ({ fresh, url }) => {
  const context = await fresh();
  const submissions = [];
  await context.route('http://example.com/**', route => {
    const request = route.request();
    submissions.push({ url: request.url(), method: request.method(), body: request.postData() });
    return route.fulfill({ contentType: 'text/plain', body: 'say: Hello & welcome\nto: Khushal Dangar' });
  });
  const page = await context.newPage();
  try {
    await page.goto(`${url}/html/forms/sending-form-data/get-method.html`);
    assert.equal(await page.title(), 'Get method example');
    assert.equal(await page.locator('#say').inputValue(), 'Hi');
    assert.equal(await page.locator('input[name="to"]').inputValue(), 'Mom');
    assert.equal(await page.locator('form').getAttribute('method'), 'get');
    assert.equal(await page.locator('form').getAttribute('action'), 'http://example.com');
    const layout = await page.locator('form').evaluate(form => ({
      width: getComputedStyle(form).width,
      labelWidth: getComputedStyle(form.querySelector('label')).width,
      inputFloat: getComputedStyle(form.querySelector('input')).float
    }));
    assert.deepEqual(layout, { width: '420px', labelWidth: '240px', inputFloat: 'right' });
    await page.locator('#say').fill('Hello & welcome');
    await page.locator('input[name="to"]').fill('Khushal Dangar');
    const evidence = new URL('../../work/R18-T037/', import.meta.url);
    await mkdir(evidence, { recursive: true });
    await page.screenshot({ path: fileURLToPath(new URL('form-filled.png', evidence)),
      clip: { x: 0, y: 0, width: 480, height: 160 } });
    await Promise.all([
      page.waitForURL('http://example.com/**'),
      page.getByRole('button', { name: 'Send my greetings' }).click()
    ]);
    const expectedURL = 'http://example.com/?say=Hello+%26+welcome&to=Khushal+Dangar';
    assert.deepEqual(submissions, [{ url: expectedURL, method: 'GET', body: null }]);
    assert.equal(page.url(), expectedURL);
    const parameters = new URL(page.url()).searchParams;
    assert.equal(parameters.get('say'), 'Hello & welcome');
    assert.equal(parameters.get('to'), 'Khushal Dangar');
    assert.equal(await page.locator('body').textContent(), 'say: Hello & welcome\nto: Khushal Dangar');
    return { defaults: { say: 'Hi', to: 'Mom' }, inputs: { say: 'Hello & welcome', to: 'Khushal Dangar' },
      layout, submissions, response: 'Local plain-text fixture; no request reaches example.com' };
  } finally { await context.close(); }
});
