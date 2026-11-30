# Results — R18-T032 (`html/introduction-to-html/getting-started/index.html`)

- **Task:** R18-T032 (Protect the layout at two widths: html/introduction-to-html/getting-started)
- **Student:** Shubham Vishal Agrawal (2601010346)
- **Command:** `node tests/course/r18-t032.mjs`
- **Tool Versions:**
  - Node.js: `v26.13.1`
  - Playwright: `1.65.1`
  - Chromium: `159.0.8154.6`

## Inputs & Checks

1. **Phase 1 (Mobile viewport: 360×800):**
   - **Input:** Load `/html/introduction-to-html/getting-started/index.html` in fresh context at 360×800.
   - **Expected:**
     - `<meta name="viewport" content="width=device-width">` present.
     - `html.scrollWidth <= 360` and `body.scrollWidth <= 360` (no horizontal overflow).
     - `<p>This is my page</p>` has non-zero bounding box (`width > 0`, `height > 0`, `left >= 0`, `right <= 360`).
     - Display and visibility computed styles are visible and unclipped.
     - Zero unmocked external requests, zero console errors, zero page errors.
     - Saved screenshot to `work/R18-T032/screenshot-360.png`.
   - **Actual:** Passed (`phase 1 (360x800 layout & overflow check): ok`).

2. **Phase 2 (Desktop viewport: 1280×800):**
   - **Input:** Load `/html/introduction-to-html/getting-started/index.html` in fresh context at 1280×800.
   - **Expected:**
     - `html.scrollWidth <= 1280` and `body.scrollWidth <= 1280`.
     - `<p>This is my page</p>` fits within viewport (`left: 8px`, `right: 1272px <= 1280px`).
     - Content text and DOM structure strictly match the 360px layout.
     - Zero unmocked external requests, zero console errors, zero page errors.
     - Saved screenshot to `work/R18-T032/screenshot-1280.png`.
   - **Actual:** Passed (`phase 2 (1280x800 layout & overflow check): ok`).

3. **Phase 3 (Deliberate overflow mutation failure check):**
   - **Input:** Injected 600px unconstrained element into 360px viewport.
   - **Expected:** `assertLayoutIntegrity` throws an assertion failure catching horizontal overflow.
   - **Actual:** Caught expected assertion error (`phase 3 (deliberate overflow mutation caught): ok`).

4. **Phase 4 (Non-zero exit on failure):**
   - **Input:** `COURSE_FORCE_FAILURE=1 node tests/course/r18-t032.mjs`
   - **Expected:** Exits with code 1 upon assertion failure.
   - **Actual:** Exited with non-zero code 1.

- **Exit Code:** `0` (`PASS r18-t032`)
