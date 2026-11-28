import { run, assert } from './harness.mjs';

await run('R18-T035', async ({ fresh, url }) => {
  const snapshots = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const context = await fresh();
    let stylesheetRequests = 0;
    const fonts = [];
    await context.route('https://fonts.googleapis.com/**', route => {
      stylesheetRequests++;
      return route.fulfill({ contentType: 'text/css', body: `
        @font-face { font-family: Lobster;
          src: url('${url}/css/web-fonts/fonts/zantroke-webfont.woff') format('woff'); }
        @font-face { font-family: Raleway;
          src: url('${url}/css/web-fonts/fonts/cicle_fina-webfont.woff') format('woff'); }
      ` });
    });
    const page = await context.newPage();
    page.on('response', response => {
      if (response.url().endsWith('.woff')) fonts.push({ file: new URL(response.url()).pathname, status: response.status() });
    });
    try {
      await page.goto(`${url}/css/web-fonts/google-font.html`);
      await page.evaluate(() => document.fonts.ready);
      const snapshot = await page.evaluate(() => {
        const elements = [...document.querySelectorAll('h1, h2, p')].map(node => {
          const css = getComputedStyle(node);
          const rect = node.getBoundingClientRect();
          return { tag: node.tagName, text: node.textContent, font: css.fontFamily,
            size: css.fontSize, lineHeight: css.lineHeight, letterSpacing: css.letterSpacing,
            wordSpacing: css.wordSpacing, rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height } };
        });
        return { elements, bodyWidth: getComputedStyle(document.body).width,
          fonts: [...document.fonts].map(face => ({ family: face.family, status: face.status })) };
      });
      assert.equal(stylesheetRequests, 1);
      assert.deepEqual(fonts.map(font => font.status), [200, 200]);
      assert.deepEqual(fonts.map(font => font.file).sort(), [
        '/css/web-fonts/fonts/cicle_fina-webfont.woff', '/css/web-fonts/fonts/zantroke-webfont.woff'
      ]);
      assert.deepEqual(snapshot.fonts, [{ family: 'Lobster', status: 'loaded' }, { family: 'Raleway', status: 'loaded' }]);
      assert.equal(snapshot.bodyWidth, '800px');
      assert.equal(snapshot.elements.length, 8);
      assert.equal(snapshot.elements.filter(element => element.tag === 'P').length, 5);
      assert.equal(snapshot.elements[0].text, 'Hipster ipsum is the best');
      assert.equal(snapshot.elements[0].size, '40px');
      for (const element of snapshot.elements) {
        assert.equal(element.rect.x, 240);
        assert.equal(element.rect.width, 800);
        assert.ok(element.rect.height > 0);
        assert.ok(element.rect.y >= 0);
        assert.ok(element.font.startsWith(element.tag === 'P' ? 'Raleway' : 'Lobster'));
        if (element.tag === 'P') {
          assert.equal(element.size, '14px');
          assert.equal(element.lineHeight, '22.4px');
          assert.equal(element.letterSpacing, '1px');
          assert.equal(element.wordSpacing, '6px');
        }
      }
      snapshots.push(snapshot);
    } finally { await context.close(); }
  }
  assert.deepEqual(snapshots[0], snapshots[1], 'Fresh contexts must have identical text, font state, and geometry');
  return { fixtureFonts: 'Zantroke as Lobster; Cicle Fina as Raleway (test only)', contexts: snapshots };
});
