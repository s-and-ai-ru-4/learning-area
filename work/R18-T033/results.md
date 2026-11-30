# Results — R18-T033 (`accessibility/multimedia/audio-transcript-ui/index.html`)

- **Task:** R18-T033 (Exercise empty/error display: accessibility/multimedia/audio-transcript-ui)
- **Student:** Shubham Vishal Agrawal (2601010346)
- **Command:** `node tests/course/r18-t033.mjs`
- **Tool Versions:**
  - Node.js: `v26.13.1`
  - Playwright: `1.65.1`
  - Chromium: `159.0.8154.6`

## Inputs & Checks

1. **Phase 1 (Valid Baseline Playback):**
   - **Input:** Load `/accessibility/multimedia/audio-transcript-ui/index.html` with valid audio assets.
   - **Expected:**
     - `<audio>` initialized with native controls removed.
     - Custom playback buttons (`.controls`) visible; fallback message (`.audio-fallback`) hidden.
     - Clicking `Play` plays audio (`paused === false`) and updates button text to `Pause`.
     - Clicking `Stop` pauses audio and resets button text to `Play`.
     - Transcript toggle button alternates between `Show transcript` (height 0) and `Hide transcript` (height 150px).
     - 0 uncaught page errors, 0 console errors, 0 unmocked external requests.
     - Screenshot saved to `work/R18-T033/screenshot-valid.png`.
   - **Actual:** Passed (`phase 1 (valid baseline): ok`).

2. **Phase 2 (Failed Asset / Empty Fixture):**
   - **Input:** Intercept and route audio assets (`viper.mp3`, `viper.ogg`) with `404 Not Found`.
   - **Expected:**
     - Fallback message displays readable explanation: `"Audio playback is unavailable"`.
     - Direct audio link (`<a href="../viper.mp3">link to the audio</a>`) visible and valid.
     - `Retry` button visible and enabled.
     - Unusable custom playback buttons hidden (`display: none`).
     - Transcript toggle button remains fully interactive and expands/collapses transcript properly.
     - 0 uncaught exceptions or page errors.
     - Screenshot saved to `work/R18-T033/screenshot-failed.png`.
   - **Actual:** Passed (`phase 2 (failed asset fallback & recovery): ok`).

3. **Phase 3 (Recovery after Restored Fixture):**
   - **Input:** Unroute asset failure, restore media endpoint, and click `Retry`.
   - **Expected:**
     - Fallback banner hides (`hidden === true`).
     - Custom playback controls restored (`display: block`).
     - Play button plays audio normally.
     - Screenshot saved to `work/R18-T033/screenshot-recovered.png`.
   - **Actual:** Passed.

4. **Phase 4 (Deliberate Mutation Verification):**
   - **Input:** Remove fallback element from DOM and assert failure detection.
   - **Expected:** Assertion catches missing fallback element and fails as intended.
   - **Actual:** Passed (`phase 3 (deliberate mutation check caught): ok`).

5. **Phase 5 (Non-zero Exit on Failure):**
   - **Input:** `COURSE_FORCE_FAILURE=1 node tests/course/r18-t033.mjs`
   - **Expected:** Exits with code 1 upon assertion failure.
   - **Actual:** Exited with non-zero code 1.

- **Exit Code:** `0` (`PASS r18-t033`)
