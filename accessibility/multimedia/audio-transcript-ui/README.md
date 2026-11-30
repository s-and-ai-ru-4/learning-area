# Audio transcript UI example

This example demonstrates an accessible HTML5 audio player featuring custom playback controls and an interactive, collapsible transcript panel:

- `index.html`: Contains the `<section class="player">` with `<audio>` element (providing `<source>` elements and fallback link `<a>`), custom button controls (`Play`, `Stop`, `Rwd`, `Fwd`, `.time`), and the `.transcript-container` panel.
- `main.js`: Removes native audio controls, wires up custom media playback event bindings (`playpause`, `stop`, `rwd`, `fwd`, `timeupdate`), and manages transcript panel expansion/collapse.
- `../custom-controls.css`: Styles the layout and appearance of the player and custom controls.

## Serve it locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open <http://127.0.0.1:8000/accessibility/multimedia/audio-transcript-ui/index.html>.

## Run the automated check

The test starts an ephemeral static HTTP server and runs Playwright in Chromium:

```bash
node tests/course/r18-t030.mjs
```

The test validates:
1. **Correct page execution:** Verifies native controls removal, visible playback controls, functional Play/Pause toggling, Stop reset, transcript expansion (0px to 150px) and collapse, and confirms 0 page/console errors.
2. **Deliberate fixture mutation verification:** Serves a temporary in-memory mutated fixture breaking the Play/Pause event binding (`playPauseBtn.onclick`), proving that `verifyAudioTranscriptUI` strictly distinguishes broken behavior from the correct implementation.
3. **Non-zero exit:** Validates that assertion failures exit with non-zero status code (`COURSE_FORCE_FAILURE=1`).
