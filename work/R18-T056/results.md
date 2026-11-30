# Results — R18-T056 (`html/tables/basic/blank-template.html`)

- **Command:** `node tests/course/r18-t056.mjs`
- **Tool Versions:**
  - Node.js: `v26.13.0`
  - Playwright: `^1.59.x` (Chromium headless shell)

## Inputs & Checks

1. **Phase 1 (Feature-present baseline):**
   - **Input:** Load `/html/tables/basic/blank-template.html` in a fresh Chromium context (`1280x800`).
   - **Expected:** `<h1>Table template</h1>` visible with non-zero bounding box, `minimal-table.css` loaded, `CSS.supports('border-collapse', 'collapse') === true`, `CSS.supports('color', 'rgb(200 200 200)') === true`, sample table renders with `border-collapse: collapse`, `th` bg `rgb(235, 235, 235)`, 2nd row (`nth-child(even)`) `td` bg `rgb(250, 250, 250)`, 3rd row (`nth-child(odd)`) `td` bg `rgb(220, 220, 220)`, and 0 page/console/network errors.
   - **Actual:** Passed (`phase 1 (feature-present baseline): ok`).

2. **Phase 2 (Feature-absent fallback):**
   - **Input:** Fresh Chromium context with `window.CSS.supports = () => false`.
   - **Expected:** Feature detection explicitly reports `"Unsupported: space-separated rgb() unavailable; using legacy rgb() fallback"`, legacy `rgb(235, 235, 235)` still styles `th`, and 0 page errors occur.
   - **Actual:** Passed (`phase 2 (feature-absent fallback): ok`).

- **Exit Code:** `0` (`PASS r18-t056`)
