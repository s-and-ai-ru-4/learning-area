# R18-T042 changed behavior & verification

## Tool versions
- Node: v26.13.1
- npm: 11.20.0
- Playwright: Version 1.65.1

## Inputs
- URL: http://127.0.0.1:<ephemeral-port>/html/multimedia-and-embedding/responsive-images/responsive.html
- Viewport: 1000x800
- Failure fixture: /\/elva-(fairy-)?800w\.jpg$/ -> HTTP 404
- Recovery: unroute fixture + click .img-fallback button

## Expected vs Actual
- Expected: phase 1 passes (valid load), phase 2 passes (fallback visible with alt text, naturalWidth 0, no uncaught errors), phase 3 passes (recovered, fallback hidden), exit 0

## Actual output (`node tests/course/r18-t042.mjs`)
```text
phase 1 (valid baseline): ok
phase 2 (failed asset): ok
phase 3 (recovery): ok
PASS r18-t042
exit=0
```
