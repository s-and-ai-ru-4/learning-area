import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const PAGE_PATH = "/javascript/oojs/introduction/oojs.html";
const EXPECTED_HREF =
  "https://developer.mozilla.org/en-US/docs/Learn/Common_questions/What_are_browser_developer_tools";

async function getFreePort() {
  const srv = createServer();
  srv.listen(0, "127.0.0.1");
  await once(srv, "listening");
  const { port } = srv.address();
  await new Promise((res, rej) => srv.close((err) => (err ? rej(err) : res())));
  return port;
}

async function waitForServer(url, timeoutMs = 10_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const resp = await fetch(url);
      if (resp.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Local server did not become ready at ${url}`);
}

async function run() {
  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const server = spawn("python3", ["-m", "http.server", String(port)], {
    cwd: REPO_ROOT,
    stdio: "ignore",
  });

  const results = {
    task: "R18-T049",
    command: "node tests/course/r18-t049.mjs",
    page: PAGE_PATH,
    timestamp: new Date().toISOString(),
    toolVersions: {
      node: process.version,
    },
    phases: [],
    passed: true,
  };

  let browser;
  try {
    await waitForServer(`${baseUrl}${PAGE_PATH}`);
    browser = await chromium.launch({ headless: true });

    // Phase 1: Baseline (correct page)
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      const pageErrors = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await page.goto(`${baseUrl}${PAGE_PATH}`, { waitUntil: "load" });

      const observation = await page.evaluate(() => {
        const p = document.querySelector("p");
        const a = document.querySelector("a");
        const rect = a ? a.getBoundingClientRect() : null;
        return {
          pText: p ? p.textContent.trim() : null,
          aVisible: Boolean(a && rect && rect.width > 0 && rect.height > 0),
          aText: a ? a.textContent.trim() : null,
          aHrefAttr: a ? a.getAttribute("href") : null,
          aHrefProp: a ? a.href : null,
          box: rect ? { width: rect.width, height: rect.height } : null,
        };
      });

      assert.ok(observation.pText && observation.pText.includes("JavaScript console"), "Paragraph must mention JavaScript console");
      assert.equal(observation.aVisible, true, "Anchor link must be visible with non-zero bounding box");
      assert.equal(observation.aText, "What are browser developer tools");
      assert.equal(observation.aHrefAttr, EXPECTED_HREF);
      assert.equal(observation.aHrefProp, EXPECTED_HREF);
      assert.deepEqual(pageErrors, [], "No page errors expected in baseline");

      // Phase 2: Deliberate fixture mutation (break anchor href)
      const mutated = await page.evaluate(() => {
        const a = document.querySelector("a");
        a.removeAttribute("href");
        return {
          aHrefAttr: a.getAttribute("href"),
          aHrefProp: a.href,
        };
      });

      assert.equal(mutated.aHrefAttr, null, "Mutated anchor must lack href attribute");
      assert.equal(mutated.aHrefProp, "", "Mutated anchor must have empty resolved href");
      assert.notEqual(mutated.aHrefAttr, EXPECTED_HREF, "Assertion distinguishes broken state from valid state");

      results.phases.push({
        name: "phase-1-baseline-and-phase-2-mutation",
        baseline: observation,
        mutated,
        passed: true,
      });

      await context.close();
      console.log("phase 1 (baseline) & phase 2 (deliberate mutation): ok");
    }

    // Phase 3: Fresh context confirms original page is unmutated
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      const pageErrors = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));

      await page.goto(`${baseUrl}${PAGE_PATH}`, { waitUntil: "load" });
      const restoredHref = await page.getAttribute("a", "href");
      assert.equal(restoredHref, EXPECTED_HREF, "Final application must contain no mutation");
      assert.deepEqual(pageErrors, [], "No page errors expected in fresh context");

      results.phases.push({
        name: "phase-3-unmutated-fresh-context",
        restoredHref,
        passed: true,
      });

      await context.close();
      console.log("phase 3 (unmutated fresh context): ok");
    }

    await mkdir(resolve(REPO_ROOT, "work/R18-T049"), { recursive: true });
    await writeFile(resolve(REPO_ROOT, "work/R18-T049/results.json"), JSON.stringify(results, null, 2) + "\n");
    console.log("PASS r18-t049");
  } catch (err) {
    results.passed = false;
    results.error = err.message;
    await mkdir(resolve(REPO_ROOT, "work/R18-T049"), { recursive: true });
    await writeFile(resolve(REPO_ROOT, "work/R18-T049/results.json"), JSON.stringify(results, null, 2) + "\n");
    throw err;
  } finally {
    if (browser) await browser.close();
    server.kill("SIGTERM");
  }
}

run().catch((err) => {
  console.error("FAIL r18-t049:", err);
  process.exit(1);
});
