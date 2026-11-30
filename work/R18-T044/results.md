# R18-T044 verification & results

## Tool versions
- Node: v26.13.1
- npm: 11.20.0
- Playwright: Version 1.65.1

## Inputs & locked fixtures
- URL: http://127.0.0.1:<ephemeral-port>/html/introduction-to-html/html-text-formatting/text-start.html
- Locked context: viewport 1000x800, deviceScaleFactor 1, locale en-US, timezone UTC
- Locked style/font fixture: Arial/Helvetica/sans-serif, 16px, line-height 24px, margin 8px
- Network guard: all non-127.0.0.1 requests aborted

## Expected vs Actual
- Expected: two fresh contexts produce identical asserted DOM & layout state, zero external requests, zero page/console errors, exit 0

## Actual output (`node tests/course/r18-t044.mjs`)
```text
context 1 (locked fixtures): ok
context 2 (fresh context parity): ok
PASS r18-t044
exit=0
```
