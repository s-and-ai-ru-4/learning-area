import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

export { assert };
export async function run(task, check) {
  const server = fork(new URL('./server.mjs', import.meta.url), [], {
    env: { ...process.env, PORT: '0' }, stdio: ['ignore', 'ignore', 'inherit', 'ipc']
  });
  let browser;
  let readyTimer;
  const pageErrors = [];
  const externalRequests = [];
  try {
    const { url } = await new Promise((resolve, reject) => {
      readyTimer = setTimeout(() => reject(new Error('Server readiness timed out')), 10000);
      server.once('message', resolve);
      server.once('error', reject);
      server.once('exit', code => reject(new Error(`Server exited before readiness (${code})`)));
    });
    clearTimeout(readyTimer);
    assert.equal((await fetch(`${url}/README.md`)).status, 200);
    browser = await chromium.launch({ headless: true });
    const fresh = async () => {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 },
        locale: 'en-US', timezoneId: 'UTC', colorScheme: 'light', serviceWorkers: 'block' });
      context.on('page', page => {
        page.setDefaultTimeout(10000);
        page.on('pageerror', error => pageErrors.push(error.message));
      });
      // Every test must opt in to individual external fixtures.
      await context.route('**/*', route => {
        if (new URL(route.request().url()).origin === url) return route.continue();
        externalRequests.push(route.request().url());
        return route.abort();
      });
      return context;
    };
    const actual = await check({ browser, fresh, url });
    assert.deepEqual(pageErrors, [], 'No unexpected browser exceptions');
    assert.deepEqual(externalRequests, [], 'No unmocked external requests');
    // Used to verify the command really exits nonzero on an assertion failure.
    if (process.env.COURSE_FORCE_FAILURE === '1') assert.fail('Intentional assertion failure');
    const evidence = new URL(`../../work/${task}/`, import.meta.url);
    await mkdir(evidence, { recursive: true });
    const require = createRequire(import.meta.url);
    await writeFile(new URL('results.json', evidence), JSON.stringify({
      task, result: 'PASS', node: process.version,
      playwright: require('playwright/package.json').version, chromium: browser.version(),
      viewport: { width: 1280, height: 800 }, unexpectedPageErrors: pageErrors, actual
    }, null, 2) + '\n');
    console.log(`${task}: PASS`);
  } finally {
    clearTimeout(readyTimer);
    try {
      if (browser) await browser.close();
    } finally {
      const stopped = once(server, 'exit');
      if (server.exitCode === null && server.signalCode === null) {
        server.kill('SIGTERM');
        const force = setTimeout(() => server.kill('SIGKILL'), 3000);
        try { await stopped; } finally { clearTimeout(force); }
      }
    }
  }
}
