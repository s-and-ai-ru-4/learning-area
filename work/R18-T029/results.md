# Results — R18-T029 (`javascript/oojs/json/heroes.html`)

- **Task:** R18-T029 (Respect motion and focus preferences: javascript/oojs/json)
- **Student:** Shubham Vishal Agrawal (2601010346)
- **Command:** `node tests/course/r18-t029.mjs`
- **Tool Versions:**
  - Node.js: `v26.13.1`
  - Playwright: `1.65.1`
  - Chromium: `159.0.8154.6`

## Inputs & Checks

1. **Phase 1a (Desktop 1280×800 under `reducedMotion: 'no-preference'`):**
   - **Input:** Load `/javascript/oojs/json/heroes.html` at 1280×800 with default motion preference.
   - **Expected:**
     - Non-animated static layout (`animationName === 'none'`, `transitionDuration === '0s'`).
     - `body` width is 800px; no horizontal overflow (`htmlScrollWidth: 1280 <= 1280`).
     - Focusing `.skip-link` displays visible focus indicator (`outlineStyle: solid`, `outlineWidth: 3px >= 2px`, `outlineColor: rgb(255, 191, 71)`).
     - Focused element fits within viewport (`left: 10`, `right <= 1280`, `top: 10`).
     - 0 page errors, 0 console errors.
     - Screenshot saved to `work/R18-T029/screenshot-desktop-1280x800-no-preference.png`.
   - **Actual:** Passed (`phase 1a (desktop no-preference): ok`).

2. **Phase 1b (Desktop 1280×800 under `reducedMotion: 'reduce'`):**
   - **Input:** Load at 1280×800 with reduced motion emulation enabled.
   - **Expected:**
     - `window.matchMedia('(prefers-reduced-motion: reduce)').matches === true`.
     - Static non-animated baseline confirmed; transitions neutralized.
     - `.skip-link` focus outline visible and element within bounds.
     - 0 page errors, 0 console errors.
     - Screenshot saved to `work/R18-T029/screenshot-desktop-1280x800-reduce.png`.
   - **Actual:** Passed (`phase 1b (desktop reduced-motion): ok`).

3. **Phase 2 (Mobile 360×800 under `reducedMotion: 'reduce'`):**
   - **Input:** Load at 360×800 with reduced motion emulation enabled.
   - **Expected:**
     - Mobile layout fits cleanly within 360px without horizontal overflow (`htmlScrollWidth: 360`, `bodyScrollWidth: 360`).
     - `.skip-link` focus outline remains visible (`outlineWidth: 3px`) and fits within 360px width.
     - 0 page errors, 0 console errors.
     - Screenshot saved to `work/R18-T029/screenshot-mobile-360x800-reduce.png`.
   - **Actual:** Passed (`phase 2 (mobile reduced-motion & focus): ok`).

4. **Phase 3 (Deliberate Mutation Verification):**
   - **Input:** Inject style `*:focus, *:focus-visible { outline: none !important; }`.
   - **Expected:** Strict assertion `outlineStyle !== 'none'` fails, verifying detection of stripped focus indicators.
   - **Actual:** Caught expected assertion error (`phase 3 (deliberate mutation check caught): ok`).

5. **Phase 4 (Non-zero Exit on Failure):**
   - **Input:** `COURSE_FORCE_FAILURE=1 node tests/course/r18-t029.mjs`
   - **Expected:** Exits with code 1 upon assertion failure.
   - **Actual:** Exited with non-zero code 1.

- **Exit Code:** `0` (`PASS r18-t029`)
