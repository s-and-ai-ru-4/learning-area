# Baseline — R18-T060 (`css/css-layout/legacy/html-skeleton-finished.html`)

- **Date:** 2026-11-30
- **Page:** `css/css-layout/legacy/html-skeleton-finished.html`
- **Anchors:** `.container`, `.row`, `.column`, `.columns`
- **Linked Stylesheets:** `normalize.css`, `skeleton.css`

## Baseline Observation (Before Edits)

- `.container` (`max-width: 960px`) renders two horizontal rows at `1280x800`:
  - Row 1: 12 `.one.column` cells (`1`–`12`), all `float: left` on the same `y` coordinate with strictly increasing `x`.
  - Row 2: 4 cells (`13`–`16`) with proportional widths (`.six.columns > .three.columns > .two.columns > .one.column`) on the second row.
- No JavaScript runs on the page, and no `pageerror` or `console.error` occurs.

## Change Made

- Preserved `html-skeleton-finished.html`, `normalize.css`, and `skeleton.css` unchanged (no mutation in the final application).
- Added `css/css-layout/legacy/README.md`, `tests/course/r18-t060.mjs` (which tests both the correct grid and a temporary in-page CSS float/width mutation), and `work/R18-T060/` evidence.
