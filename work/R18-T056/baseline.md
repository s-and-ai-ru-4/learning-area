# Baseline — R18-T056 (`html/tables/basic/blank-template.html`)

- **Date:** 2026-11-30
- **Page:** `html/tables/basic/blank-template.html`
- **Linked Stylesheet:** `html/tables/basic/minimal-table.css`
- **Scripts:** None

## Baseline Observation (Before Edits)

- `blank-template.html` renders `<h1>Table template</h1>` with `font-family: sans-serif` inherited from `minimal-table.css`.
- No JavaScript runs on the page, and no `pageerror` or `console.error` occurs on load.
- `minimal-table.css` originally used only CSS Color Level 4 space-separated `rgb(R G B)` values (`rgb(200 200 200)`, `rgb(190 190 190)`, `rgb(235 235 235)`, `rgb(250 250 250)`, `rgb(220 220 220)`) without legacy comma-separated `rgb(R, G, B)` fallbacks.

## Change Made

- Preserved `blank-template.html` unchanged to retain its teaching purpose as a blank table starter.
- Added legacy comma-separated `rgb(R, G, B)` fallback declarations immediately before each space-separated `rgb(R G B)` declaration in `html/tables/basic/minimal-table.css`.
- Added `html/tables/basic/README.md` documenting local serving and `node tests/course/r18-t056.mjs`.
- Added `tests/course/r18-t056.mjs` to test both feature-present and stubbed feature-absent (`CSS.supports` returning `false`) paths.
