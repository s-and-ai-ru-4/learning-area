/**
 * R18-T046: Walkthrough test for bouncing-balls canvas demo.
 *
 * This Playwright test verifies the bouncing-balls.html page:
 *   - canvas element exists and is visible
 *   - h1 heading reads "bouncing balls"
 *   - canvas dimensions match the viewport
 *   - 25 Ball objects are created in the `balls` array
 *   - no uncaught page errors
 *   - takes a screenshot for evidence
 *
 * Usage:  node tests/course/r18-t046.mjs
 */

import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, "..", "..");
const RESULTS_DIR = resolve(REPO_ROOT, "work", "R18-T046");
const PAGE_PATH = "/javascript/apis/introduction/bouncing-balls.html";
const PORT = 9846;
const BASE_URL = `http://127.0.0.1:${PORT}`;

/** Start a python3 HTTP server rooted at REPO_ROOT. */
function startServer() {
  const proc = spawn("python3", ["-m", "http.server", String(PORT)], {
    cwd: REPO_ROOT,
    stdio: "ignore",
  });
  return proc;
}

/** Wait until the server responds on the given URL. */
async function waitForServer(url, retries = 30, delayMs = 300) {
  for (let i = 0; i < retries; i++) {
    try {
      const resp = await fetch(url);
      if (resp.ok) return;
    } catch {
      /* not ready yet */
    }
    await sleep(delayMs);
  }
  throw new Error(`Server at ${url} did not start in time`);
}

// ── Main ────────────────────────────────────────────────────────────────
async function main() {
  const results = {
    task: "R18-T046",
    page: PAGE_PATH,
    timestamp: new Date().toISOString(),
    assertions: [],
    passed: true,
    error: null,
  };
  const pageErrors = [];

  let server;
  let browser;

  try {
    // 1. Start HTTP server
    server = startServer();
    await waitForServer(BASE_URL);

    // 2. Launch headless Chromium
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
    });
    const page = await context.newPage();

    // Collect page errors
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // 3. Navigate to bouncing-balls page
    await page.goto(`${BASE_URL}${PAGE_PATH}`, {
      waitUntil: "domcontentloaded",
    });

    // Allow the animation loop to initialise balls
    await sleep(1000);

    // ── Assertions ──────────────────────────────────────────────────

    // A1: Canvas element exists and is visible
    const canvasVisible = await page.isVisible("canvas");
    results.assertions.push({
      id: "A1",
      name: "canvas element exists and is visible",
      passed: canvasVisible,
    });
    if (!canvasVisible) throw new Error("A1 failed: canvas not visible");

    // A2: h1 text
    const h1Text = await page.textContent("h1");
    const h1OK = h1Text.trim() === "bouncing balls";
    results.assertions.push({
      id: "A2",
      name: "h1 says 'bouncing balls'",
      expected: "bouncing balls",
      actual: h1Text.trim(),
      passed: h1OK,
    });
    if (!h1OK) throw new Error(`A2 failed: h1 text is "${h1Text.trim()}"`);

    // A3: Canvas dimensions match viewport
    const dims = await page.evaluate(() => {
      const c = document.querySelector("canvas");
      return {
        canvasWidth: c.width,
        canvasHeight: c.height,
        vpWidth: window.innerWidth,
        vpHeight: window.innerHeight,
      };
    });
    const dimsOK =
      dims.canvasWidth === dims.vpWidth && dims.canvasHeight === dims.vpHeight;
    results.assertions.push({
      id: "A3",
      name: "canvas dimensions match viewport",
      expected: `${dims.vpWidth}x${dims.vpHeight}`,
      actual: `${dims.canvasWidth}x${dims.canvasHeight}`,
      passed: dimsOK,
    });
    if (!dimsOK) throw new Error("A3 failed: canvas dims mismatch");

    // A4: 25 balls created
    const ballCount = await page.evaluate(() => {
      /* The global `balls` array is declared in main.js */
      return typeof balls !== "undefined" ? balls.length : -1;
    });
    const ballsOK = ballCount === 25;
    results.assertions.push({
      id: "A4",
      name: "25 balls are created",
      expected: 25,
      actual: ballCount,
      passed: ballsOK,
    });
    if (!ballsOK)
      throw new Error(`A4 failed: expected 25 balls, got ${ballCount}`);

    // A5: No page errors
    const noErrors = pageErrors.length === 0;
    results.assertions.push({
      id: "A5",
      name: "no uncaught page errors",
      errors: pageErrors,
      passed: noErrors,
    });
    if (!noErrors)
      throw new Error(`A5 failed: page errors: ${pageErrors.join("; ")}`);

    // ── Screenshot ──────────────────────────────────────────────────
    const screenshotPath = resolve(RESULTS_DIR, "screenshot.png");
    await page.screenshot({ path: screenshotPath, fullPage: false });
    results.screenshotPath = screenshotPath;

    console.log("✅ All assertions passed.");
  } catch (err) {
    results.passed = false;
    results.error = err.message;
    console.error("❌ Test failed:", err.message);
  } finally {
    // 4. Cleanup
    if (browser) await browser.close().catch(() => {});
    if (server) {
      server.kill("SIGTERM");
      // Ensure the process is dead
      await sleep(500);
      try {
        server.kill("SIGKILL");
      } catch {
        /* already exited */
      }
    }

    // 5. Write results JSON
    mkdirSync(RESULTS_DIR, { recursive: true });
    writeFileSync(
      resolve(RESULTS_DIR, "results.json"),
      JSON.stringify(results, null, 2) + "\n"
    );
  }

  process.exit(results.passed ? 0 : 1);
}

main();
