# Results — R18-T057 (`javascript/apis/fetching-data/fetch-start.html`)

- **Command:** `node tests/course/r18-t057.mjs`
- **Tool Versions:**
  - Node.js: `v26.13.0`
  - Playwright: `^1.59.x` (Chromium headless shell)

## Inputs & Checks

1. **Phase 1 (Baseline DOM & layout):**
   - **Input:** Load `/javascript/apis/fetching-data/fetch-start.html` in a fresh Chromium context (`1280x800`).
   - **Expected:** Title `"Fetch starting point"`, `#verse-choose` visible (`350px` width), `body` `500px` width, 4 options (`Verse 1`–`Verse 4`), initial value `"Verse 1"`, empty `<pre>`.
   - **Actual:** Passed (`phase 1 (baseline DOM & layout): ok`).

2. **Phase 2 (Interaction & walkthrough assets):**
   - **Input:** Select `"Verse 3"` in `#verse-choose` and fetch `verse1.txt`–`verse4.txt`.
   - **Expected:** `#verse-choose` value becomes `"Verse 3"`, `<pre>` remains empty, `verse1.txt`–`verse4.txt` return `200` with non-empty text, and 0 page/console/network errors occur.
   - **Actual:** Passed (`phase 2 (interaction & walkthrough assets): ok`).

- **Exit Code:** `0` (`PASS r18-t057`)
