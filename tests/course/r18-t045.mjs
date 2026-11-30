import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
const pagePath = "/javascript/oojs/bouncing-balls/index.html";
const results = {
  task: "R18-T045",
  command: "node tests/course/r18-t045.mjs",
  page: pagePath,
  inputs: {
    supportedViewport: { width: 960, height: 640 },
    resizedViewport: { width: 800, height: 600 },
    unsupportedStubs: ["getContext returns null", "getContext is missing", "getContext throws"],
  },
  expected: [
    "Canvas 2D path: visible labelled canvas, 25 balls, backing/computed dimensions match viewport, no fallback",
    "Canvas click: live region announces that one ball changed color",
    "Resize: backing/computed dimensions update to 800 × 600",
    "Unsupported paths: canvas hidden; role=status fallback names Canvas 2D and unavailable animation",
    "No unexpected page errors; browser/server cleaned up after success or failure",
  ],
  checks: [],
  toolVersions: { node: process.version, playwright: "unknown", chromium: "unknown", python: "unknown" },
};
let browser;
let server;
let serverOutput = "";

async function getPort() {
  const socket = createServer();
  socket.listen(0, "127.0.0.1");
  await once(socket, "listening");
  const { port } = socket.address();
  await new Promise((resolveClose, rejectClose) =>
    socket.close((error) => (error ? rejectClose(error) : resolveClose())),
  );
  return port;
}

async function waitForServer(url) {
  const deadline = Date.now() + 10_000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
      lastError = new Error(`Server returned HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 100));
  }
  throw new Error(`Local server did not become ready: ${lastError}`);
}

async function openFreshPage(baseUrl, configureContext = () => {}) {
  const context = await browser.newContext({ viewport: { width: 960, height: 640 } });
  await configureContext(context);
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(`${baseUrl}${pagePath}`, { waitUntil: "load" });
  return { context, page, pageErrors };
}

function record(name, expected, actual) {
  const check = { name, expected, actual, passed: JSON.stringify(expected) === JSON.stringify(actual) };
  results.checks.push(check);
  console.log(JSON.stringify(check));
  assert.deepEqual(actual, expected, name);
}

try {
  results.toolVersions.playwright = require("playwright/package.json").version;
  const pythonVersion = spawnSync("python3", ["--version"], { encoding: "utf8" });
  results.toolVersions.python = (pythonVersion.stdout || pythonVersion.stderr).trim();
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    const browserVersion = spawnSync(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, ["--version"], { encoding: "utf8" });
    results.toolVersions.chromium = (browserVersion.stdout || browserVersion.stderr).trim() || "unavailable";
  }
  const port = await getPort();
  server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
    cwd: repositoryRoot,
    stdio: ["ignore", "pipe", "pipe"],
  });
  server.stdout.on("data", (chunk) => (serverOutput += chunk));
  server.stderr.on("data", (chunk) => (serverOutput += chunk));
  server.once("error", (error) => {
    serverOutput += `\n${error.stack ?? error.message}`;
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  await waitForServer(`${baseUrl}${pagePath}`);
  browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {}),
  });
  results.toolVersions.chromium = browser.version();

  const supported = await openFreshPage(baseUrl);
  try {
    const initial = await supported.page.locator("canvas").evaluate((canvas) => ({
      hidden: canvas.hidden,
      contextType: canvas.getContext("2d")?.constructor.name ?? null,
      width: canvas.width,
      height: canvas.height,
      cssWidth: getComputedStyle(canvas).width,
      cssHeight: getComputedStyle(canvas).height,
      ballCount: canvas.dataset.ballCount,
      fallbackHidden: document.querySelector("#canvas-fallback").hidden,
      accessibleName: canvas.getAttribute("aria-label"),
    }));
    assert.equal(initial.hidden, false, "supported browser displays the canvas");
    assert.equal(initial.contextType, "CanvasRenderingContext2D");
    assert.equal(initial.width, 960);
    assert.equal(initial.height, 640);
    assert.equal(initial.cssWidth, "960px");
    assert.equal(initial.cssHeight, "640px");
    assert.equal(initial.ballCount, "25");
    assert.equal(initial.fallbackHidden, true);
    assert.match(initial.accessibleName, /bouncing balls/i);
    record("Canvas 2D supported path", {
      contextType: "CanvasRenderingContext2D",
      width: 960,
      height: 640,
      ballCount: "25",
      fallbackHidden: true,
    }, {
      contextType: initial.contextType,
      width: initial.width,
      height: initial.height,
      ballCount: initial.ballCount,
      fallbackHidden: initial.fallbackHidden,
    });

    await supported.page.mouse.click(400, 300);
    const interactionText = await supported.page.locator("#interaction-status").textContent();
    record("Canvas click interaction", "Changed one ball’s color.", interactionText);
    await supported.page.setViewportSize({ width: 800, height: 600 });
    await supported.page.waitForFunction(
      () => window.innerWidth === 800 && window.innerHeight === 600 &&
        document.querySelector("canvas").width === 800 && document.querySelector("canvas").height === 600,
      null,
      { timeout: 5_000 },
    );
    const resized = await supported.page.locator("canvas").evaluate((canvas) => ({
      width: canvas.width,
      height: canvas.height,
      cssWidth: getComputedStyle(canvas).width,
      cssHeight: getComputedStyle(canvas).height,
    }));
    record("Canvas resize layout", { width: 800, height: 600, cssWidth: "800px", cssHeight: "600px" }, resized);
    record("Supported path page errors", [], supported.pageErrors);
  } finally {
    await supported.context.close();
  }

  for (const [name, value] of [
    ["null 2D context", null],
    ["missing getContext API", "missing"],
    ["throwing getContext API", "throws"],
  ]) {
    const unsupported = await openFreshPage(baseUrl, (context) =>
      context.addInitScript((stub) => {
        if (stub === "missing") {
          Object.defineProperty(HTMLCanvasElement.prototype, "getContext", { configurable: true, value: undefined });
        } else if (stub === "throws") {
          Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
            configurable: true,
            value() { throw new Error("Canvas context unavailable"); },
          });
        } else {
          Object.defineProperty(HTMLCanvasElement.prototype, "getContext", { configurable: true, value() { return null; } });
        }
      }, value),
    );
    try {
      const state = await unsupported.page.evaluate(() => ({
        canvasHidden: document.querySelector("canvas").hidden,
        fallbackHidden: document.querySelector("#canvas-fallback").hidden,
        fallbackRole: document.querySelector("#canvas-fallback").getAttribute("role"),
        fallbackText: document.querySelector("#canvas-fallback").textContent.trim().replace(/\s+/g, " "),
      }));
      assert.equal(state.canvasHidden, true);
      assert.equal(state.fallbackHidden, false);
      assert.equal(state.fallbackRole, "status");
      assert.match(state.fallbackText, /Canvas 2D API/);
      assert.match(state.fallbackText, /animation is unavailable/);
      record(`Fallback: ${name}`, {
        canvasHidden: true,
        fallbackHidden: false,
        fallbackRole: "status",
        explainsUnsupportedCanvas: true,
      }, {
        canvasHidden: state.canvasHidden,
        fallbackHidden: state.fallbackHidden,
        fallbackRole: state.fallbackRole,
        explainsUnsupportedCanvas: /Canvas 2D API/.test(state.fallbackText) && /animation is unavailable/.test(state.fallbackText),
      });
      record(`Fallback page errors: ${name}`, [], unsupported.pageErrors);
    } finally {
      await unsupported.context.close();
    }
  }

  assert.ok(results.checks.every((check) => check.passed), "all recorded results must pass");
  console.log(`PASS: ${results.checks.length} checks; Node ${results.toolVersions.node}, Playwright ${results.toolVersions.playwright}, Chromium ${results.toolVersions.chromium}`);
} catch (error) {
  const errorText = error.stack ?? String(error);
  const launchCause = errorText.split("\n").filter((line) => /bootstrap_check_in|Permission denied|Operation not permitted/.test(line)).slice(0, 2);
  results.error = [errorText.split("\n")[0], ...launchCause].join("\n");
  if (!results.checks.some((check) => !check.passed)) {
    results.checks.push({ name: "Execution failure", expected: "All browser assertions complete successfully", actual: results.error, passed: false });
  }
  console.error(results.error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    server.kill("SIGTERM");
    await Promise.race([once(server, "exit"), new Promise((resolveDelay) => setTimeout(resolveDelay, 2_000))]);
    if (server.exitCode === null) server.kill("SIGKILL");
  }
  results.serverOutput = serverOutput.trim();
  await writeFile(resolve(repositoryRoot, "work/R18-T045/results.json"), `${JSON.stringify(results, null, 2)}\n`);
}
