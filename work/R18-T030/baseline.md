# Baseline — R18-T030 (`accessibility/multimedia/audio-transcript-ui/index.html`)

- **Date:** 2026-11-30
- **Student:** Shubham Vishal Agrawal (2601010346)
- **Task:** R18-T030 (Catch a plausible UI regression: accessibility/multimedia/audio-transcript-ui)
- **Page:** `accessibility/multimedia/audio-transcript-ui/index.html`
- **Source anchors:** `audio`, `a`, `button`
- **Linked Stylesheets:** `../custom-controls.css`
- **Linked Scripts:** `main.js`

## Baseline Observation (Before Edits)

- `index.html` features an accessible audio player layout with custom controls and a collapsible transcript panel.
- On page load, `main.js` executes `player.removeAttribute('controls')`, stripping browser-native controls and relying on custom `.controls` buttons.
- Visible behavior:
  - Play/Pause toggle: Clicking `.playpause` starts audio playback and toggles the button label from `Play` to `Pause`. Clicking again pauses audio and restores `Play`.
  - Stop button: Clicking `.stop` pauses audio, resets `currentTime` to `0`, and restores the play button label to `Play`.
  - Transcript panel: Initially has `height: 0px`. Clicking `.transcript-container button` expands the panel to `height: 150px` and updates button label to `Hide transcript`. Clicking again collapses it back to `0px` and restores `Show transcript`.
  - Fallback anchor: `<audio>` contains `<a href="../viper.mp3">link to the audio</a>` providing direct access to the audio file.
- The unmodified target behavior is functional, with zero page or console errors.

## Change Made

- In accordance with the task instructions: *"The correct page passes and the deliberate fixture mutation fails for the intended behavioral reason; the final application contains no mutation."*
- Preserved `index.html`, `main.js`, and `custom-controls.css` unmodified in the repository.
- Added `accessibility/multimedia/audio-transcript-ui/README.md` documenting local serving and automated check execution.
- Added `tests/course/r18-t030.mjs`:
  - Verifies the real unmodified page passes all DOM, style, and event interaction assertions.
  - Intercepts `main.js` in a temporary in-memory browser route to deliberately break the `playPauseBtn.onclick` event handler, confirming that `verifyAudioTranscriptUI` strictly catches the regression and fails with an `AssertionError`.
  - Verifies non-zero exit on failure and `COURSE_FORCE_FAILURE=1`.
