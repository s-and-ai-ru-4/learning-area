# Results — R18-T058 (`accessibility/multimedia/custom-controls-OOJS/index.html`)

- **Command:** `node tests/course/r18-t058.mjs`
- **Tool Versions:**
  - Node.js: `v26.13.0`
  - Playwright: `^1.59.x` (Chromium headless shell)

## Inputs & Checks

1. **Phase 1 (`index.html` baseline & controls):**
   - **Input:** Load `/accessibility/multimedia/custom-controls-OOJS/index.html` in a fresh Chromium context (`1280x800`).
   - **Expected:** `audio` and `video` present with fallback `<a>` links (`../viper.mp3`, `../rabbit320.mp4`), native `controls` removed, 2 `.controls` bars rendered with `['Play', 'Stop', 'Rwd', 'Fwd']` and `'00:00'`, and 0 page/console errors.
   - **Actual:** Passed (`phase 1 (index.html baseline & controls): ok`).

2. **Phase 2 (Safe text rendering companion):**
   - **Input:** Submit `<img src=x onerror="window.__xssTriggered=true"> & <b>bold</b>` in `text-preview.html`.
   - **Expected:** `#track-output` `textContent` equals the exact payload string, `childElementCount === 0`, `0` `<img>`/`<b>` elements, `window.__xssTriggered === false`, non-zero bounding box, and 0 page errors.
   - **Actual:** Passed (`phase 2 (safe text rendering companion): ok`).

- **Exit Code:** `0` (`PASS r18-t058`)
