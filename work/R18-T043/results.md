# R18-T043 verification & results

## Tool versions
- Node: v26.13.1
- npm: 11.20.0
- Playwright: Version 1.65.1

## Inputs
- URL: http://127.0.0.1:<ephemeral-port>/javascript/building-blocks/functions/conflict.html
- Viewport: 1000x800
- Repeated interactions: 2 extra greeting() calls + 2 isolated demo-toggle clicks + post-cleanup click/timer check

## Expected vs Actual
- Expected: phase 1 passes (single <p>, 1 initial alert, 1 intentional SyntaxError, 0 unexpected errors); phase 2 passes (1 update per interaction, 0 duplicate nodes, 0 active listeners/timers after cleanup); exit 0

## Actual output (`node tests/course/r18-t043.mjs`)
```text
phase 1 (baseline load): ok
phase 2 (repeated interactions & cleanup): ok
PASS r18-t043
exit=0
```
