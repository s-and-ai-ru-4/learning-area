# Results — R18-T060 (`css/css-layout/legacy/html-skeleton-finished.html`)

- **Command:** `node tests/course/r18-t060.mjs`
- **Tool Versions:**
  - Node.js: `v26.13.0`
  - Playwright: `^1.59.x` (Chromium headless shell)

## Inputs & Checks

1. **Phase 1 (Correct skeleton grid):**
   - **Input:** Load `/css/css-layout/legacy/html-skeleton-finished.html` at `1280x800`.
   - **Expected:** `.container` `maxWidth: 960px`, 12 floated columns on Row 1, 4 proportional floated columns (`14 > 15 > 16 > 13`) on Row 2, 0 page/console errors.
   - **Actual:** Passed (`phase 1 (correct skeleton grid): ok`).

2. **Phase 2 (Deliberate temporary fixture mutation):**
   - **Input:** Inject temporary test style `.column, .columns { float: none !important; width: 100% !important; }` and run `assertSkeletonGridLayout(page)`.
   - **Expected:** `assertSkeletonGridLayout` fails with `"must float left"` / `"same horizontal row"` assertion error; final repo files remain unmutated.
   - **Actual:** Passed (`phase 2 (deliberate temporary fixture mutation caught): ok`).

- **Exit Code:** `0` (`PASS r18-t060`)
