# R18-T040 baseline

URL: http://127.0.0.1:<port>/accessibility/multimedia/custom-controls-OOJS/index.html

## Files inspected
- `accessibility/multimedia/custom-controls-OOJS/index.html`: renders an `<audio>` player (`viper.mp3`/`viper.ogg`, fallback `<a>`) and a `<video>` player (`rabbit320.mp4`/`rabbit320.webm`, fallback `<a>`).
- `accessibility/multimedia/custom-controls-OOJS/main.js`: removes native `controls` attributes, injects `.controls` (`Play`, `Stop`, `Rwd`, `Fwd`, `00:00`) into both `.player` sections, and wires `PlayerController` click and `timeupdate` handlers.
- `accessibility/multimedia/custom-controls.css`: sizes `.player` to `480px` wide and `.controls` to `36px` tall.

## Observed baseline behavior
- Native `controls` are removed; custom `.controls` bars render inside both `.player` regions with fallback `<a>` links preserved inside `<audio>` and `<video>`.
- Clicking `Play` toggles the button label to `Pause`; clicking `Stop` pauses playback, resets `currentTime` to `0`, and restores the label to `Play`.
- Source decision: application files are kept unchanged (no defect manufactured); `tests/course/r18-t040.mjs` verifies the real page passes and a temporary in-memory `context.route` mutation breaking `playPauseBtn.onclick` fails for the expected behavioral assertion.
