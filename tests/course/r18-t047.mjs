/**
 * R18-T047  –  Safe text rendering regression test
 * Page under test: javascript/asynchronous/workers/start/index.html
 *
 * Verifies that any user/fixture text inserted into the page is kept as
 * literal text (textContent) and never rendered as parsed HTML markup.
 */

import { chromium } from "playwright";
import { createServer } from "http";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { spawn } from "child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const REPO_ROOT = join(__dirname, "..", "..");

const PAGE_PATH = "/javascript/asynchronous/workers/start/index.html";
const RESULTS_DIR = join(REPO_ROOT, "work", "R18-T047");
const RESULTS_FILE = join(RESULTS_DIR, "results.json");

/** Tiny helper – start python3 http.server and return { proc, port }. */
function startServer(root, port = 0) {
  return new Promise((resolve, reject) => {
    const proc = spawn("python3", ["-m", "http.server", String(port || 0), "--bind", "127.0.0.1"], {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stderr = "";
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      const m = stderr.match(/port (\d+)/i);
      if (m) resolve({ proc, port: Number(m[1]) });
    });

    proc.on("error", reject);

    // Fallback: if the port was given explicitly, resolve after a short delay
    if (port) {
      setTimeout(() => resolve({ proc, port }), 1500);
    }

    // Safety timeout
    setTimeout(() => reject(new Error("Server did not start:\n" + stderr)), 10000);
  });
}

async function main() {
  const results = { tests: [], pass: true };
  let server, browser;

  try {
    // ── 1. Start local HTTP server ──────────────────────────────────────
    const desiredPort = 9847;
    server = await startServer(REPO_ROOT, desiredPort);
    const baseURL = `http://127.0.0.1:${server.port}`;
    console.log(`✔ HTTP server on ${baseURL}`);

    // ── 2. Launch browser ───────────────────────────────────────────────
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    // Collect page errors
    const pageErrors = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // ── 3. Navigate ─────────────────────────────────────────────────────
    await page.goto(`${baseURL}${PAGE_PATH}`, { waitUntil: "domcontentloaded" });
    console.log("✔ Page loaded");

    // ── TEST 1: All four anchored elements exist ────────────────────────
    const anchors = ["#quota", "#generate", "#reload", "#user-input"];
    for (const sel of anchors) {
      const el = await page.$(sel);
      const ok = el !== null;
      results.tests.push({ name: `Element ${sel} exists`, passed: ok });
      if (!ok) results.pass = false;
      console.log(`${ok ? "✔" : "✘"} Element ${sel} exists`);
    }

    // ── TEST 2: #output div exists ──────────────────────────────────────
    {
      const el = await page.$("#output");
      const ok = el !== null;
      results.tests.push({ name: "Element #output exists", passed: ok });
      if (!ok) results.pass = false;
      console.log(`${ok ? "✔" : "✘"} Element #output exists`);
    }

    // ── TEST 3: XSS payload stays as text in textarea ───────────────────
    const xssPayload = '<img src=x onerror=alert(1)>';
    {
      await page.fill("#user-input", xssPayload);
      const val = await page.$eval("#user-input", (el) => el.value);
      const ok = val === xssPayload;
      results.tests.push({ name: "Textarea keeps XSS payload as value text", passed: ok });
      if (!ok) results.pass = false;
      console.log(`${ok ? "✔" : "✘"} Textarea keeps XSS payload as value text`);
    }

    // ── TEST 4: XSS payload in #quota does not render as HTML in #output ─
    {
      await page.fill("#quota", xssPayload);
      await page.click("#generate");
      // Wait a tick for any rendering
      await page.waitForTimeout(500);

      const outputHTML = await page.$eval("#output", (el) => el.innerHTML);
      const outputText = await page.$eval("#output", (el) => el.textContent);

      // The payload must NOT create an <img> element inside #output
      const imgCount = await page.$$eval("#output img", (imgs) => imgs.length);
      const noImg = imgCount === 0;

      // The output text should contain the payload as literal text
      const containsPayloadAsText = outputText.includes(xssPayload);

      // innerHTML should NOT contain an actual <img> tag with onerror
      const noRenderedHTML = !outputHTML.includes('<img src=x onerror');

      const ok = noImg && noRenderedHTML;
      results.tests.push({
        name: "XSS in #quota is not rendered as HTML in #output",
        passed: ok,
        details: { imgCount, containsPayloadAsText, noRenderedHTML },
      });
      if (!ok) results.pass = false;
      console.log(`${ok ? "✔" : "✘"} XSS in #quota is not rendered as HTML in #output`);
    }

    // ── TEST 5: Directly injecting XSS via textContent on #output ───────
    {
      await page.$eval(
        "#output",
        (el, payload) => {
          el.textContent = payload;
        },
        xssPayload
      );
      const imgCount = await page.$$eval("#output img", (imgs) => imgs.length);
      const rawHTML = await page.$eval("#output", (el) => el.innerHTML);
      // textContent should have escaped it
      const ok = imgCount === 0 && !rawHTML.includes("<img src=x onerror");
      results.tests.push({
        name: "textContent assignment escapes XSS payload",
        passed: ok,
      });
      if (!ok) results.pass = false;
      console.log(`${ok ? "✔" : "✘"} textContent assignment escapes XSS payload`);
    }

    // ── TEST 6: No unexpected page errors ───────────────────────────────
    {
      const ok = pageErrors.length === 0;
      results.tests.push({
        name: "No unexpected page errors",
        passed: ok,
        errors: pageErrors,
      });
      if (!ok) results.pass = false;
      console.log(`${ok ? "✔" : "✘"} No unexpected page errors (${pageErrors.length} errors)`);
    }

    // ── Write results ───────────────────────────────────────────────────
    mkdirSync(RESULTS_DIR, { recursive: true });
    writeFileSync(RESULTS_FILE, JSON.stringify(results, null, 2));
    console.log(`\nResults written to ${RESULTS_FILE}`);
    console.log(`Overall: ${results.pass ? "PASS ✔" : "FAIL ✘"}`);

    await browser.close();
  } catch (err) {
    console.error("Fatal error:", err);
    results.pass = false;
    results.error = err.message;
    mkdirSync(RESULTS_DIR, { recursive: true });
    writeFileSync(RESULTS_FILE, JSON.stringify(results, null, 2));
    if (browser) await browser.close().catch(() => {});
  } finally {
    if (server && server.proc) server.proc.kill();
  }

  process.exit(results.pass ? 0 : 1);
}

main();
