# R18-T044 baseline

URL: http://127.0.0.1:<port>/html/introduction-to-html/html-text-formatting/text-start.html

## Files inspected
- `html/introduction-to-html/html-text-formatting/text-start.html`: static HTML starter page (`<title>Quick hummus recipe</title>`) with unformatted recipe text inside `<body>` and no linked scripts, stylesheets, images, or web fonts.

## Observed baseline behavior
- Main rendered content: plain text (`Quick hummus recipe`, `Ingredients`, `Instructions`, `Storage`), `body.childElementCount === 0`.
- Network & runtime: 0 external requests, 0 scripts, 0 timers, 0 console errors, 0 `pageerror`s.
- Determinism: static output depends only on browser viewport and default font metrics.
- Static page decision: `text-start.html` is kept unchanged to retain MDN's starter teaching purpose; deterministic parity across two fresh browser contexts with locked viewport, font fixture, and external-network blocking is verified via `tests/course/r18-t044.mjs`.
