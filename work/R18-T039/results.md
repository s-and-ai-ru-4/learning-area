# R18-T039 changed behavior & verification

## Tool versions
- Node: v26.13.1
- npm: 11.20.0
- Playwright: Version 1.65.1

## Inputs
- URL: http://127.0.0.1:<ephemeral-port>/html/forms/toggle-switch-example/index.html
- Viewports: desktop (1000x800), mobile (375x800)
- Motion modes: no-preference, reduce
- Keyboard actions: Tab to focus #power, Space to toggle On/Off

## Expected vs Actual
- Expected: focus outline >= 2px solid with >= 2px offset at both widths; reduced-motion sets transitionDuration to 0s and updates immediately; no-preference preserves 0.4s; zero errors; exit 0

## Actual output (`node tests/course/r18-t039.mjs`)
```text
desktop (no-preference): ok
desktop (reduce): ok
mobile (no-preference): ok
mobile (reduce): ok
PASS r18-t039
exit=0
```
