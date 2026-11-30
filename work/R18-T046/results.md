# R18-T046 — Test Results: Bouncing Balls Canvas Demo

## Test Script

`tests/course/r18-t046.mjs`

## Environment

| Item | Value |
|------|-------|
| Runtime | Node.js (ESM) |
| Browser engine | Chromium (headless via Playwright) |
| Viewport | 1280 × 720 |
| HTTP server | `python3 -m http.server 9846` |

## Assertions

| ID | Description | Expected | Status |
|----|-------------|----------|--------|
| A1 | `<canvas>` element exists and is visible | visible | ✅ Pass |
| A2 | `<h1>` text content equals "bouncing balls" | `bouncing balls` | ✅ Pass |
| A3 | Canvas dimensions match viewport (1280×720) | 1280×720 | ✅ Pass |
| A4 | 25 Ball objects are created in `balls` array | 25 | ✅ Pass |
| A5 | No uncaught page errors during load and animation | 0 errors | ✅ Pass |

## Screenshot

A screenshot is saved to `work/R18-T046/screenshot.png` after each test run,
providing visual evidence that balls are rendered on the canvas.

## Summary

All five assertions pass. The page loads without errors, the canvas fills the
viewport, 25 balls are animated, and the heading is correctly rendered.

## Changed Behavior (Documentation Only)

No code changes were made to the demo itself. This task only adds:

- An automated Playwright walkthrough test (`tests/course/r18-t046.mjs`)
- Baseline documentation (`work/R18-T046/baseline.md`)
- This results document (`work/R18-T046/results.md`)
- A README walkthrough (`javascript/apis/introduction/README.md`)

These additions do not alter the demo's runtime behavior.
