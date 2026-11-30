# R18-T045 baseline and verification

## Baseline before edits

Inspected `javascript/oojs/bouncing-balls/index.html`, `main.js`, and `style.css` at `main` (`21973263ba859ff3477919087b488157f9d618a6`). The page contained a bare `<canvas>`; its script immediately called `canvas.getContext("2d")` without checking for a canvas element, a callable API, an exception, or a null context. The script stopped after defining random color helpers: it drew no balls, had no animation or event behavior, and gave no fallback message. CSS hid overflow, so an empty/unsupported canvas appeared as a blank page.

## Change

Complete the Canvas 2D bouncing-balls teaching demo with 25 animated balls, edge reflection, collision color changes, click-to-change-color feedback, and responsive canvas dimensions. If Canvas 2D is unavailable, missing, or throws, hide the inert canvas and expose a concise live status that names the missing Canvas 2D API. Keep the fallback readable on narrow screens.

## Regression inputs and expected behavior

- Fresh Chromium context, 960 × 640 viewport, real Canvas 2D context: visible canvas, 960 × 640 backing and computed dimensions, 25 balls, hidden fallback, accessible name.
- Click canvas: live status announces that one ball changed color.
- Resize viewport to 800 × 600: backing and computed dimensions update.
- Fresh contexts with `getContext()` returning `null`, missing `getContext`, or throwing: canvas hidden, `role="status"` fallback shown, explicit Canvas 2D unsupported and animation unavailable text.
- No unexpected page errors in either path.
- Every assertion is strict; a failure exits nonzero. Browser and local server are closed in `finally`.

## Run

Install dependencies with `npm install`, install the Playwright Chromium browser with `npx playwright install chromium`, then run `node tests/course/r18-t045.mjs` from the repository root. An existing Chrome executable can be selected with `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.

The test writes actual versus expected checks and runtime versions to `work/R18-T045/results.json`. In this managed run, the standalone Playwright process could not launch Chrome, so its browser-context assertions did not execute. The supported rendering, click, resize, and null-context fallback were separately checked through the connected browser Playwright API in two new tabs; all passed and neither page logged errors. The connected browser API does not expose its browser version or a way to create an isolated browser context, so those manual checks supplement the runner evidence and do not replace the fresh-context test.
