# R18-T040 verification & results

## Tool versions
- Node: v26.13.1
- npm: 11.20.0
- Playwright: Version 1.65.1

## Inputs
- URL: http://127.0.0.1:<ephemeral-port>/accessibility/multimedia/custom-controls-OOJS/index.html
- Viewport: 1000x800
- Fixture mutation (in-memory only): replaced this.playPauseBtn.onclick binding in main.js

## Expected vs Actual
- Expected: real page passes (2 players, custom controls, Play/Pause/Stop state, 0 errors); mutated fixture fails Play/Pause assertion as intended; final app contains no mutation; exit 0

## Actual output (`node tests/course/r18-t040.mjs`)
```text
correct page: ok
broken fixture (expected failure caught): ok
PASS r18-t040
exit=0
```
