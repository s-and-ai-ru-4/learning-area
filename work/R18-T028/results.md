# Results — R18-T028 (`tools-testing/cross-browser-testing/automation/index.html`)

- **Task:** R18-T028 (Keep fixture text as text: tools-testing/cross-browser-testing/automation)
- **Student:** Shubham Vishal Agrawal (2601010346)
- **Command:** `node tests/course/r18-t028.mjs`
- **Tool Versions:**
  - Node.js: `v26.13.1`
  - Playwright: `1.65.1`
  - Chromium: `159.0.8154.6`

## Inputs & Checks

1. **Phase 1 (`index.html` Baseline Safe Text Check):**
   - **Input:** Load `/tools-testing/cross-browser-testing/automation/index.html` in a fresh Chromium context.
   - **Expected:**
     - 5 total `<p>` elements rendered: 1 empty placeholder + 4 array items (`1. Chris`, `2. Bob`, `3. Mark`, `4. Paul`).
     - Every rendered paragraph has `childElementCount === 0` (rendered strictly as text).
     - Body layout is `display: flex`.
     - 0 page errors, 0 console errors, 0 unmocked external requests.
     - Screenshot saved to `work/R18-T028/screenshot-baseline.png`.
   - **Actual:** Passed (`phase 1 (index.html baseline safe text): ok`).

2. **Phase 2 (Safe Text-Rendering Companion `text-rendering.html`):**
   - **Input:** Load `/tools-testing/cross-browser-testing/automation/text-rendering.html` and test payloads:
     - Payload 1: `<img src=x onerror="window.__xssTriggered = true"> & <b>bold text</b>`
     - Payload 2: `<script>window.__xssTriggered = true</script><svg onload="window.__xssTriggered = true">test</svg>`
     - Payload 3: `Plain text item without markup`
     - Payload 4: `"><script>window.__xssTriggered = true</script><a href="javascript:void(0)">link</a>`
   - **Expected:**
     - `#rendered-output` textContent strictly matches the input string.
     - `childElementCount === 0` across all payloads.
     - 0 injected `<img>`, `<b>`, `<script>`, `<svg>`, or `<a>` elements.
     - `window.__xssTriggered === false` (0 event handlers executed).
     - Non-zero bounding dimensions and visible rendering.
     - 0 page errors, 0 console errors.
     - Screenshot saved to `work/R18-T028/screenshot-companion.png`.
   - **Actual:** Passed (`phase 2 (companion safe text rendering): ok`).

3. **Phase 3 (Deliberate Mutation Verification):**
   - **Input:** Simulate unsafe assignment via `innerHTML` with markup payload.
   - **Expected:** Strict assertion `childElementCount === 0` fails, catching the mutation.
   - **Actual:** Caught expected assertion failure (`phase 3 (deliberate unsafe mutation check caught): ok`).

4. **Phase 4 (Non-zero Exit on Failure):**
   - **Input:** `COURSE_FORCE_FAILURE=1 node tests/course/r18-t028.mjs`
   - **Expected:** Exits with code 1 upon assertion failure.
   - **Actual:** Exited with non-zero code 1.

- **Exit Code:** `0` (`PASS r18-t028`)
