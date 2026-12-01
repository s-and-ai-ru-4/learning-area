import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');
const TARGET_DIR = path.join(ROOT, 'accessibility', 'assessment-start', 'assessment-files');
const WORK_DIR = path.join(ROOT, 'work', 'R18-T052');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
};

function startStaticServer(rootDir) {
  const server = http.createServer(async (req, res) => {
    try {
      const reqPath = (req.url || '/').split('?')[0];
      const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
      const fullPath = path.resolve(rootDir, rel);
      if (!fullPath.startsWith(rootDir + path.sep) && fullPath !== rootDir) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      const data = await fs.readFile(fullPath);
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function waitForServerReady(url, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry until timeout
    }
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`Server at ${url} did not become ready within ${timeoutMs}ms`);
}

function rectsOverlap(a, b, tolerance = 1) {
  return !(
    a.right <= b.left + tolerance ||
    b.right <= a.left + tolerance ||
    a.bottom <= b.top + tolerance ||
    b.bottom <= a.top + tolerance
  );
}

async function verifyViewport(browser, baseUrl, width, height) {
  const label = `${width}x${height}`;
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();

  const pageErrors = [];
  const failedLocalResponses = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.url().startsWith(baseUrl) && res.status() >= 400) {
      failedLocalResponses.push({ url: res.url(), status: res.status() });
    }
  });

  try {
    await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle').catch(() => {});

    // Verify teaching purpose markers remain intact
    const teachingMarkers = await page.evaluate(() => ({
      hasFontHeader: Boolean(document.querySelector('.header font[size="7"]')),
      hasDivNav: Boolean(document.querySelector('div.nav')),
      hasShowHideDiv: Boolean(document.querySelector('div.show-hide')),
      hasNameInput: Boolean(document.querySelector('#name')),
      hasCommentInput: Boolean(document.querySelector('#comment')),
      theadUsesTd: document.querySelectorAll('table thead td').length === 6,
    }));
    assert.equal(teachingMarkers.hasFontHeader, true, `${label}: teaching header markup must remain intact`);
    assert.equal(teachingMarkers.hasDivNav, true, `${label}: div.nav markup must remain intact`);
    assert.equal(teachingMarkers.hasShowHideDiv, true, `${label}: div.show-hide markup must remain intact`);
    assert.equal(teachingMarkers.hasNameInput, true, `${label}: #name input must exist`);
    assert.equal(teachingMarkers.hasCommentInput, true, `${label}: #comment input must exist`);
    assert.equal(teachingMarkers.theadUsesTd, true, `${label}: starter table markup must remain intact`);

    const initialLayout = await page.evaluate(() => {
      const doc = document.documentElement;
      const vw = window.innerWidth;
      const isInsideIntentionalScroll = (el) => {
        let cur = el.parentElement;
        while (cur) {
          const ox = getComputedStyle(cur).overflowX;
          if (ox === 'auto' || ox === 'scroll') return true;
          cur = cur.parentElement;
        }
        return false;
      };

      const overflowElements = [];
      for (const el of document.querySelectorAll('body, body *')) {
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        if (isInsideIntentionalScroll(el)) continue;
        if (r.right > vw + 1 || r.left < -1) {
          overflowElements.push({
            tag: el.tagName.toLowerCase(),
            className: el.className || '',
            id: el.id || '',
            left: r.left,
            right: r.right,
            width: r.width,
          });
        }
      }

      const header = document.querySelector('.header').getBoundingClientRect().toJSON();
      const navEl = document.querySelector('.nav');
      const nav = navEl.getBoundingClientRect().toJSON();
      const navOverflow = {
        scrollWidth: navEl.scrollWidth,
        clientWidth: navEl.clientWidth,
        scrollHeight: navEl.scrollHeight,
        clientHeight: navEl.clientHeight,
      };
      const navLinks = [...document.querySelectorAll('.nav a')].map((a) => ({
        text: a.textContent.trim(),
        rect: a.getBoundingClientRect().toJSON(),
        scrollWidth: a.scrollWidth,
        clientWidth: a.clientWidth,
      }));
      const searchInput = document.querySelector('.search input[type="search"]').getBoundingClientRect().toJSON();
      const searchSubmitEl = document.querySelector('.search input[type="submit"]');
      const searchSubmit = {
        rect: searchSubmitEl.getBoundingClientRect().toJSON(),
        scrollWidth: searchSubmitEl.scrollWidth,
        clientWidth: searchSubmitEl.clientWidth,
      };

      const main = document.querySelector('main').getBoundingClientRect().toJSON();
      const article = document.querySelector('article').getBoundingClientRect().toJSON();
      const secondary = document.querySelector('.secondary').getBoundingClientRect().toJSON();
      const footer = document.querySelector('footer').getBoundingClientRect().toJSON();

      const tableEl = document.querySelector('table');
      const tableStyle = getComputedStyle(tableEl);
      const table = {
        rect: tableEl.getBoundingClientRect().toJSON(),
        overflowX: tableStyle.overflowX,
        scrollWidth: tableEl.scrollWidth,
        clientWidth: tableEl.clientWidth,
      };

      const imgs = [...document.querySelectorAll('img')].map((img) => ({
        src: img.getAttribute('src'),
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
        rect: img.getBoundingClientRect().toJSON(),
      }));

      const audioEl = document.querySelector('audio');
      const audio = audioEl.getBoundingClientRect().toJSON();

      const showHideEl = document.querySelector('.show-hide');
      const commentWrapperEl = document.querySelector('.comment-wrapper');

      return {
        innerWidth: vw,
        docClientWidth: doc.clientWidth,
        docScrollWidth: doc.scrollWidth,
        bodyScrollWidth: document.body.scrollWidth,
        horizontalOverflowPx: Math.max(0, doc.scrollWidth - doc.clientWidth),
        overflowElements,
        header,
        nav,
        navOverflow,
        navLinks,
        searchInput,
        searchSubmit,
        main,
        article,
        secondary,
        footer,
        table,
        imgs,
        audio,
        initialShowHideText: showHideEl.textContent.trim(),
        initialCommentWrapperDisplay: getComputedStyle(commentWrapperEl).display,
      };
    });

    assert.equal(initialLayout.docScrollWidth <= initialLayout.docClientWidth, true,
      `${label}: unexpected horizontal overflow (scrollWidth=${initialLayout.docScrollWidth}, clientWidth=${initialLayout.docClientWidth})`);
    assert.equal(initialLayout.bodyScrollWidth <= width, true,
      `${label}: body.scrollWidth (${initialLayout.bodyScrollWidth}) exceeds viewport width (${width})`);
    assert.deepEqual(initialLayout.overflowElements, [],
      `${label}: elements overflow viewport: ${JSON.stringify(initialLayout.overflowElements)}`);

    // Nav & controls clipping/overlap checks
    assert.equal(initialLayout.navOverflow.scrollWidth <= initialLayout.navOverflow.clientWidth + 1, true,
      `${label}: .nav horizontally clipped`);
    assert.equal(initialLayout.navOverflow.scrollHeight <= initialLayout.navOverflow.clientHeight + 2, true,
      `${label}: .nav vertically clipped (${initialLayout.navOverflow.scrollHeight} > ${initialLayout.navOverflow.clientHeight})`);
    for (let i = 0; i < initialLayout.navLinks.length; i += 1) {
      const link = initialLayout.navLinks[i];
      assert.equal(link.rect.left >= 0 && link.rect.right <= width + 1, true, `${label}: nav link "${link.text}" out of bounds`);
      assert.equal(link.scrollWidth <= link.clientWidth + 1, true, `${label}: nav link "${link.text}" text clipped`);
      for (let j = i + 1; j < initialLayout.navLinks.length; j += 1) {
        assert.equal(rectsOverlap(link.rect, initialLayout.navLinks[j].rect), false,
          `${label}: nav links "${link.text}" and "${initialLayout.navLinks[j].text}" overlap`);
      }
    }
    assert.equal(initialLayout.searchInput.width >= 100 && initialLayout.searchInput.right <= width + 1, true,
      `${label}: search input clipped or too narrow`);
    assert.equal(initialLayout.searchSubmit.rect.right <= width + 1, true, `${label}: search Go button out of bounds`);
    assert.equal(initialLayout.searchSubmit.scrollWidth <= initialLayout.searchSubmit.clientWidth + 1, true,
      `${label}: search Go button clipped`);
    assert.equal(rectsOverlap(initialLayout.searchInput, initialLayout.searchSubmit.rect), false,
      `${label}: search input and Go button overlap`);

    // Media & table checks
    for (const img of initialLayout.imgs) {
      assert.equal(img.complete && img.naturalWidth > 0, true, `${label}: image ${img.src} failed to load`);
      assert.equal(img.rect.left >= 0 && img.rect.right <= width + 1, true, `${label}: image ${img.src} overflows`);
    }
    assert.equal(initialLayout.audio.width > 0 && initialLayout.audio.right <= width + 1, true,
      `${label}: audio control overflows`);
    assert.equal(initialLayout.table.rect.left >= 0 && initialLayout.table.rect.right <= width + 1, true,
      `${label}: table box exceeds viewport`);
    if (initialLayout.table.scrollWidth > initialLayout.table.clientWidth + 1) {
      assert.equal(['auto', 'scroll'].includes(initialLayout.table.overflowX), true,
        `${label}: wide table must have intentional overflow-x scroll`);
    }

    // Content order checks
    assert.equal(initialLayout.header.bottom <= initialLayout.nav.top + 1, true, `${label}: header should be above nav`);
    assert.equal(initialLayout.nav.bottom <= initialLayout.main.top + 1, true, `${label}: nav should be above main`);
    assert.equal(initialLayout.main.bottom <= initialLayout.footer.top + 1, true, `${label}: main should be above footer`);
    if (width < 1024) {
      assert.equal(initialLayout.article.bottom <= initialLayout.secondary.top + 1, true,
        `${label}: article should stack above .secondary on narrow viewport`);
    } else {
      assert.equal(initialLayout.article.right <= initialLayout.secondary.left + 1, true,
        `${label}: article should sit left of .secondary on desktop viewport`);
    }

    // Initial comments state
    assert.equal(initialLayout.initialShowHideText, 'Show comments');
    assert.equal(initialLayout.initialCommentWrapperDisplay, 'none');

    await page.screenshot({ path: path.join(WORK_DIR, `final-${label}-collapsed.png`), fullPage: true });

    // Toggle comments open and test #name and #comment anchors
    await page.click('.show-hide');

    const expandedLayout = await page.evaluate(() => {
      const doc = document.documentElement;
      const showHideEl = document.querySelector('.show-hide');
      const wrapperEl = document.querySelector('.comment-wrapper');
      const nameEl = document.querySelector('#name');
      const commentEl = document.querySelector('#comment');
      const submitEl = document.querySelector('.comment-form input[type="submit"]');
      return {
        showHideText: showHideEl.textContent.trim(),
        wrapperDisplay: getComputedStyle(wrapperEl).display,
        docClientWidth: doc.clientWidth,
        docScrollWidth: doc.scrollWidth,
        horizontalOverflowPx: Math.max(0, doc.scrollWidth - doc.clientWidth),
        nameRect: nameEl.getBoundingClientRect().toJSON(),
        commentRect: commentEl.getBoundingClientRect().toJSON(),
        submitRect: submitEl.getBoundingClientRect().toJSON(),
        submitScrollWidth: submitEl.scrollWidth,
        submitClientWidth: submitEl.clientWidth,
      };
    });

    assert.equal(expandedLayout.showHideText, 'Hide comments');
    assert.equal(expandedLayout.wrapperDisplay, 'block');
    assert.equal(expandedLayout.docScrollWidth <= expandedLayout.docClientWidth, true,
      `${label}: expanded comments caused horizontal overflow`);
    assert.equal(expandedLayout.nameRect.width > 120 && expandedLayout.nameRect.left >= 0 && expandedLayout.nameRect.right <= width + 1, true,
      `${label}: #name input clipped or out of bounds`);
    assert.equal(expandedLayout.commentRect.width > 120 && expandedLayout.commentRect.left >= 0 && expandedLayout.commentRect.right <= width + 1, true,
      `${label}: #comment input clipped or out of bounds`);
    assert.equal(expandedLayout.nameRect.bottom <= expandedLayout.commentRect.top + 1, true,
      `${label}: #name should appear above #comment`);
    assert.equal(expandedLayout.commentRect.bottom <= expandedLayout.submitRect.top + 1, true,
      `${label}: #comment should appear above submit button`);
    assert.equal(expandedLayout.submitRect.right <= width + 1, true,
      `${label}: submit button out of bounds`);
    assert.equal(expandedLayout.submitScrollWidth <= expandedLayout.submitClientWidth + 1, true,
      `${label}: submit button text clipped`);

    await page.screenshot({ path: path.join(WORK_DIR, `final-${label}-expanded.png`), fullPage: true });

    // Submit a comment using #name and #comment
    const initialComments = await page.locator('.comment-container li').count();
    await page.fill('#name', 'Ada Lovelace');
    await page.fill('#comment', 'Bears are fascinating wildlife subjects.');
    await page.click('.comment-form input[type="submit"]');

    const postSubmit = await page.evaluate(() => {
      const doc = document.documentElement;
      const items = [...document.querySelectorAll('.comment-container li')].map((li) => ({
        author: li.querySelector('p:nth-child(1)')?.textContent || '',
        body: li.querySelector('p:nth-child(2)')?.textContent || '',
        rect: li.getBoundingClientRect().toJSON(),
      }));
      return {
        docClientWidth: doc.clientWidth,
        docScrollWidth: doc.scrollWidth,
        nameValue: document.querySelector('#name').value,
        commentValue: document.querySelector('#comment').value,
        items,
      };
    });

    assert.equal(postSubmit.items.length, initialComments + 1, `${label}: comment should be appended`);
    assert.equal(postSubmit.items.at(-1).author, 'Ada Lovelace');
    assert.equal(postSubmit.items.at(-1).body, 'Bears are fascinating wildlife subjects.');
    assert.equal(postSubmit.nameValue, '', `${label}: #name should clear after submit`);
    assert.equal(postSubmit.commentValue, '', `${label}: #comment should clear after submit`);
    assert.equal(postSubmit.docScrollWidth <= postSubmit.docClientWidth, true,
      `${label}: horizontal overflow after comment submission`);

    // Toggle comments closed again
    await page.click('.show-hide');
    const collapsedAgain = await page.evaluate(() => ({
      showHideText: document.querySelector('.show-hide').textContent.trim(),
      wrapperDisplay: getComputedStyle(document.querySelector('.comment-wrapper')).display,
    }));
    assert.equal(collapsedAgain.showHideText, 'Show comments');
    assert.equal(collapsedAgain.wrapperDisplay, 'none');

    assert.deepEqual(pageErrors, [], `${label}: unexpected pageerrors: ${pageErrors.join('; ')}`);
    assert.deepEqual(failedLocalResponses, [], `${label}: failed local requests: ${JSON.stringify(failedLocalResponses)}`);

    return {
      viewport: label,
      passed: true,
      pageErrors,
      failedLocalResponses,
      initialLayout: {
        docClientWidth: initialLayout.docClientWidth,
        docScrollWidth: initialLayout.docScrollWidth,
        horizontalOverflowPx: initialLayout.horizontalOverflowPx,
        tableScrollWidth: initialLayout.table.scrollWidth,
        tableClientWidth: initialLayout.table.clientWidth,
        tableOverflowX: initialLayout.table.overflowX,
        navHeight: initialLayout.nav.height,
        articleRect: initialLayout.article,
        secondaryRect: initialLayout.secondary,
      },
      expandedLayout: {
        docClientWidth: expandedLayout.docClientWidth,
        docScrollWidth: expandedLayout.docScrollWidth,
        horizontalOverflowPx: expandedLayout.horizontalOverflowPx,
        nameRect: expandedLayout.nameRect,
        commentRect: expandedLayout.commentRect,
        submitRect: expandedLayout.submitRect,
        submitScrollWidth: expandedLayout.submitScrollWidth,
        submitClientWidth: expandedLayout.submitClientWidth,
      },
      commentCountAfterSubmit: postSubmit.items.length,
    };
  } finally {
    await context.close();
  }
}

async function main() {
  await fs.mkdir(WORK_DIR, { recursive: true });
  const { server, port } = await startStaticServer(TARGET_DIR);
  const baseUrl = `http://127.0.0.1:${port}`;
  let browser;
  try {
    await waitForServerReady(`${baseUrl}/index.html`);
    browser = await chromium.launch();
    const res360 = await verifyViewport(browser, baseUrl, 360, 800);
    const res1280 = await verifyViewport(browser, baseUrl, 1280, 800);
    const summary = {
      verifiedAt: new Date().toISOString(),
      target: 'accessibility/assessment-start/assessment-files/index.html',
      results: {
        '360x800': res360,
        '1280x800': res1280,
      },
    };
    await fs.writeFile(path.join(WORK_DIR, 'after-results.json'), JSON.stringify(summary, null, 2));
    console.log('PASS: R18-T052 layout & interaction checks passed at 360x800 and 1280x800');
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error('FAIL:', err);
  process.exitCode = 1;
});
