# Audio transcript UI example

This example demonstrates an accessible audio player featuring custom playback controls paired with an interactive, togglable transcript (`Show transcript` / `Hide transcript`).

## Features & Error/Fallback Handling

- **Custom audio player:** Native controls are removed in favor of custom buttons (`Play`/`Pause`, `Stop`, `Rwd`, `Fwd`, and elapsed time display).
- **Error & fallback state:** When HTML5 audio format playback is unsupported or audio files fail to load (network/asset failure), the custom playback controls are hidden and a readable fallback message is displayed containing a direct link (`<a>`) to the audio file along with a `Retry` button.
- **Resilient transcript UI:** The transcript toggle button and container remain completely functional and accessible regardless of audio playback status, allowing users to access the content.
- **Recovery:** When the media source or network connectivity is restored, clicking `Retry` reloads the audio, restores the playback controls, and resumes normal player behavior without uncaught errors.

## Serve it locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open <http://127.0.0.1:8000/accessibility/multimedia/audio-transcript-ui/index.html>.

## Run the automated check

The test starts an ephemeral static server and drives Chromium with Playwright:

```bash
node tests/course/r18-t033.mjs
```

The test validates:
1. **Valid baseline:** Successful media load, functional playback controls, hidden fallback, and transcript toggle.
2. **Empty/failed asset fixture:** Simulates failed audio assets (404 / unsupported format), verifies readable fallback display with link (`<a>`), hides unusable playback buttons, verifies transcript remains interactive, and asserts zero uncaught page/console errors.
3. **Recovery:** Restores the fixture, triggers retry, and confirms custom controls and playback functionality are cleanly restored.
4. **Failure mode verification:** Exits non-zero on assertion failure or when `COURSE_FORCE_FAILURE=1`.
