# Baseline — R18-T033 (`accessibility/multimedia/audio-transcript-ui/index.html`)

- **Date:** 2026-11-30
- **Student:** Shubham Vishal Agrawal (2601010346)
- **Task:** R18-T033 (Exercise empty/error display: accessibility/multimedia/audio-transcript-ui)
- **Page:** `accessibility/multimedia/audio-transcript-ui/index.html`
- **Source anchors:** `audio`, `a`, `button`
- **Linked Stylesheets:** `../custom-controls.css`
- **Linked Scripts:** `main.js`

## Baseline Observation (Before Edits)

- `index.html` presents an audio player paired with custom playback buttons (`.playpause`, `.stop`, `.rwd`, `.fwd`) and an interactive transcript toggle.
- On initialization, `main.js` unconditionally executed `player.removeAttribute('controls')`, hiding native browser audio controls.
- When audio sources failed to load (e.g., 404 response on `../viper.mp3` and `../viper.ogg` or unsupported media formats):
  - The fallback message inside `<audio>` (`<p>Your browser doesn't support HTML5 audio. Here is a <a href="../viper.mp3">link to the audio</a> instead.</p>`) remained invisible to users because modern browsers do not display child fallback elements of `<audio>` once `<audio>` is parsed as a supported tag.
  - The custom playback buttons remained visible on screen in an unusable, non-functional state.
  - Clicking the `Play` button triggered `player.play()`, which rejected with an unhandled exception (`NotSupportedError` / `no supported sources`), logging uncaught errors.
- The transcript container and its toggle button functioned independently.

## Change Made

- Enhanced `index.html` with an accessible `.audio-fallback` container containing a readable fallback explanation, direct link (`<a>`), and a `Retry` button, styled to integrate seamlessly within `.player`.
- Updated `main.js`:
  - Added capability detection (`canPlayType`) and source error listeners to reliably catch asset loading and codec failures.
  - Display `.audio-fallback` and hide broken custom player buttons (`.controls`) upon error.
  - Added `.catch()` handling on `player.play()` to prevent uncaught promise rejections.
  - Implemented recovery logic on `Retry` (`player.load()`), restoring custom controls once the media fixture is restored.
  - Ensured the transcript toggle button remains fully usable regardless of audio player state.
- Added `accessibility/multimedia/audio-transcript-ui/README.md` documenting the feature, local execution, and test steps.
- Created `tests/course/r18-t033.mjs` verifying baseline playback, empty/failed asset handling, recovery upon restored fixture, and deliberate failure detection.
