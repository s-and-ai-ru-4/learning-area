# Results — R18-T059 (`html/forms/sending-form-data/get-method.html`)

- **Command:** `node tests/course/r18-t059.mjs`
- **Tool Versions:**
  - Node.js: `v26.13.0`
  - Playwright: `^1.59.x` (Chromium headless shell)

## Inputs & Checks

1. **Phase 1 (`1280x800`, `reducedMotion: 'no-preference'`):**
   - **Expected:** Static layout (`form` `420px`, `#say` `"Hi"`, `to` `"Mom"`), no animations/transitions, `Tab` focuses `#say` with visible outline (`outlineStyle !== 'none'`, `outlineWidth > 0`), typing updates `#say`, `Tab` reaches `to` and `button`, 0 errors.
   - **Actual:** Passed (`phase 1 (1280px no-preference): ok`).

2. **Phase 2 (`1280x800`, `reducedMotion: 'reduce'`):**
   - **Expected:** `prefers-reduced-motion: reduce` matches, all controls remain visible and usable with visible focus indicator, 0 errors.
   - **Actual:** Passed (`phase 2 (1280px reduced-motion): ok`).

3. **Phase 3 (`375x667`, `reducedMotion: 'reduce'`):**
   - **Expected:** Narrow-width layout keeps `#say`, `to`, and `button` usable and keyboard focus indicator visible, 0 errors.
   - **Actual:** Passed (`phase 3 (375px reduced-motion & focus): ok`).

- **Exit Code:** `0` (`PASS r18-t059`)
