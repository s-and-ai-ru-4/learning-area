# R18-T036 — issue #23

Baseline: `21973263ba859ff3477919087b488157f9d618a6`.
Native Chromium playback passed. The existing fallback is appropriate for a
browser that does not recognize the video element, but is hidden in a browser
that recognizes the element without supporting the source. `baseline.txt`
captures the pre-change check failing with a missing-capability stub (exit 1).
Both unsupported fixtures disable media responses as well as altering capability
detection; they do not claim Chromium loses its native decoder internally.

The change exposes the existing paragraph when the video API or WebM support
is unavailable. No fake native video implementation is installed.
Inputs: real local WebM playback, missing `canPlayType`, empty `canPlayType` result.
Expected: native playback progresses in the supported case; visible download
text and no unusable video element in each unsupported case. Actual observations
and Node/Playwright/Chromium versions are in `results.json`.

Run: `node tests/course/r18-t036.mjs` after setup in the example README.
`failure-path.txt` records intentional assertion failure returning exit 1.
No real-device/hardware claims are made. Remove coursework evidence from any
later upstream submission.
