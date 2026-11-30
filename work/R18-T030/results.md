# Results — R18-T030 (`accessibility/multimedia/audio-transcript-ui/index.html`)

- **Task:** R18-T030 (Catch a plausible UI regression: accessibility/multimedia/audio-transcript-ui)
- **Student:** Shubham Vishal Agrawal (2601010346)
- **Command:** `node tests/course/r18-t030.mjs`
- **Tool Versions:**
  - Node.js: `v26.13.1`
  - Playwright: `1.65.1`
  - Chromium: `159.0.8154.6`

## Inputs & Checks

1. **Phase 1 (Real Unmodified Page Execution — Correct State):**
   - **Input:** Load `/accessibility/multimedia/audio-transcript-ui/index.html` at 1000×800.
   - **Expected:**
     - `<audio>` has native controls removed.
     - Fallback `<a href="../viper.mp3">link to the audio</a>` present.
     - Custom `.controls` bar visible (height 36px) with 4 non-zero size buttons (`Play`, `Stop`, `Rwd`, `Fwd`).
     - Clicking `.playpause` switches text to `Pause` and sets `audio.paused === false`.
     - Clicking `.stop` pauses audio, resets `currentTime === 0`, and restores text to `Play`.
     - Transcript toggle expands panel from `0px` to `150px` (`Hide transcript`) and collapses back to `0px` (`Show transcript`).
     - 0 page errors, 0 console errors.
     - Screenshot saved to `work/R18-T030/screenshot-correct.png`.
   - **Actual:** Passed (`phase 1 (correct page): ok`).

2. **Phase 2 (Deliberate In-Memory Fixture Mutation Check):**
   - **Input:** Serve temporary in-memory route replacing `playPauseBtn.onclick` with a broken empty handler.
   - **Expected:**
     - Clicking `.playpause` fails assertion `Play click must switch label to Pause`.
     - Throws `assert.AssertionError`.
     - Screenshot saved to `work/R18-T030/screenshot-mutated.png`.
   - **Actual:** Caught expected assertion failure (`phase 2 (broken fixture caught): ok`).

3. **Phase 3 (Non-zero Exit on Failure):**
   - **Input:** `COURSE_FORCE_FAILURE=1 node tests/course/r18-t030.mjs`
   - **Expected:** Exits with code 1 upon assertion failure.
   - **Actual:** Exited with non-zero code 1.

- **Exit Code:** `0` (`PASS r18-t030`)
