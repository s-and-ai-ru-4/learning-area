# R18-T047 — Results Report

## Summary

| Item | Status |
|------|--------|
| Task | R18-T047 |
| Page | `javascript/asynchronous/workers/start/index.html` |
| Test file | `tests/course/r18-t047.mjs` |
| Overall | **PASS** ✔ |

## Changes Made

### 1. `main.js` — Minimal Safe Implementation

The originally empty `main.js` was populated with a minimal implementation that:

- Queries all five anchored elements (`#quota`, `#generate`, `#reload`, `#user-input`, `#output`).
- On **Generate** click → writes the quota value into `#output` using **`textContent`** (safe; never parses HTML).
- On **Reload** click → calls `document.location.reload()`.

No `innerHTML` or `document.write` is used anywhere.

### 2. Regression Test (`tests/course/r18-t047.mjs`)

The Playwright test covers:

| # | Test | Result |
|---|------|--------|
| 1 | All four anchored elements exist (`#quota`, `#generate`, `#reload`, `#user-input`) | ✔ |
| 2 | `#output` div exists | ✔ |
| 3 | XSS payload `<img src=x onerror=alert(1)>` typed into `#user-input` stays as textarea value text | ✔ |
| 4 | XSS payload placed in `#quota` and "Generate" clicked → no `<img>` element rendered in `#output` | ✔ |
| 5 | `textContent` assignment on `#output` properly escapes HTML entities | ✔ |
| 6 | No unexpected page errors | ✔ |

## Proof of Safety

- The injected string `<img src=x onerror=alert(1)>` appears as **literal text** in both the textarea value and the `#output` div's `textContent`.
- Zero `<img>` elements are created inside `#output` after injection.
- The `innerHTML` of `#output` contains the HTML-entity-escaped version of the payload, confirming `textContent` is in use.

## Verdict

The page renders all user/fixture text safely using `textContent`. The regression test confirms no XSS vector exists through the `#quota` → `#output` path or the `#user-input` textarea.
