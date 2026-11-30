# Baseline — R18-T058 (`accessibility/multimedia/custom-controls-OOJS/index.html`)

- **Date:** 2026-11-30
- **Page:** `accessibility/multimedia/custom-controls-OOJS/index.html`
- **Anchors:** `audio`, `a`, `video`
- **Scripts/Styles:** `../custom-controls.css`, `main.js`

## Baseline Observation (Before Edits)

- `index.html` renders one `<audio>` player (with `<a href="../viper.mp3">` fallback) and one `<video>` player (with `<a href="../rabbit320.mp4">` fallback).
- `main.js` removes the native `controls` attribute and appends 2 `.controls` bars (`Play`, `Stop`, `Rwd`, `Fwd`, `00:00`) using `textContent` exclusively.
- `index.html` has no user text input.

## Change Made

- Preserved `index.html` and `main.js` unchanged to retain the MDN OOJS custom-controls teaching example.
- Added an isolated companion `accessibility/multimedia/custom-controls-OOJS/text-preview.html` demonstrating safe plain-text rendering of arbitrary user input via `textContent`.
- Added `accessibility/multimedia/custom-controls-OOJS/README.md`, `tests/course/r18-t058.mjs`, and `work/R18-T058/` evidence.
