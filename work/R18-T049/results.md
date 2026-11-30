# Results — R18-T049 (`javascript/oojs/introduction/oojs.html`)

- **Command:** `node tests/course/r18-t049.mjs`
- **Tool Versions:**
  - Node.js: `v26.13.1`
  - Playwright: `^1.65.1` (Chromium headless)

## Inputs & Checks

1. **Phase 1 (Baseline — valid page):**
   - **Input:** Load `/javascript/oojs/introduction/oojs.html` in a fresh Chromium context (`1280×800`).
   - **Expected:** `<p>` mentions `"JavaScript console"`, `<a>` is visible with non-zero bounding box, text `"What are browser developer tools"`, `href` equal to `https://developer.mozilla.org/en-US/docs/Learn/Common_questions/What_are_browser_developer_tools`, and 0 page errors.
   - **Actual:** Passed (`phase 1 (baseline) & phase 2 (deliberate mutation): ok`).

2. **Phase 2 (Deliberate mutation — broken anchor fixture):**
   - **Input:** Temporarily remove the `href` attribute on `<a>` in-page via `page.evaluate`.
   - **Expected:** `getAttribute("href")` is `null`, `a.href` is `""`, and the assertion distinguishes the broken state from the expected `href`.
   - **Actual:** Passed.

3. **Phase 3 (Fresh context — no permanent mutation):**
   - **Input:** Open a new fresh Chromium context and reload `/javascript/oojs/introduction/oojs.html`.
   - **Expected:** `<a>` `href` matches the original MDN URL and 0 page errors occur.
   - **Actual:** Passed (`phase 3 (unmutated fresh context): ok`).

- **Exit Code:** `0` (`PASS r18-t049`)
- Detailed JSON output is saved in `work/R18-T049/results.json`.
