# R18-T054 Baseline vs. Changed & Expected vs. Actual Results

- **Target page**: `html/forms/custom-radio-styles/index.html`
- **Anchors**: `form`, `input`
- **Test script**: `tests/course/r18-t054.mjs` (`PASS: R18-T054 idempotency, listener/timer cleanup, and custom radio toggle checks passed`)

## Baseline vs. Changed Results

`html/forms/custom-radio-styles/index.html` is pure HTML + inline CSS with no linked scripts or stylesheets. Baseline inspection confirmed it already exhibits clean, idempotent behavior (no duplicate listeners, no active timers, and no generated DOM nodes), so the target file was left untouched and a regression test + documentation were added.

| Metric | Baseline | After (Unchanged Target) |
| --- | --- | --- |
| Linked scripts / stylesheets | 0 / 0 (1 inline `<style>`) | 0 / 0 (1 inline `<style>`) |
| DOM node count (initial -> after toggles) | 19 -> 19 | 19 -> 19 (across all 3 reload cycles) |
| `setTimeout` / `setInterval` / `rAF` created | 0 / 0 / 0 | 0 / 0 / 0 |
| Page-owned `addEventListener` calls | 0 | 0 |
| `change` events per distinct radio toggle | 1 | 1 (and 0 when clicking already-checked radio) |
| Uncaught `pageerror`s | 0 | 0 |

## Expected vs. Actual Results (from `node tests/course/r18-t054.mjs`)

| Check | Expected | Actual | Status |
| --- | --- | --- | --- |
| Initial anchors (`form`, 3 radios) | `form` present; `cherry`, `banana`, `strawberry` unchecked; `19` DOM nodes | `hasForm: true`, `radioValues: ["cherry","banana","strawberry"]`, `checkedCount: 0`, `domNodeCount: 19` | PASS |
| Repeated toggles (`cherry`, `banana`, `strawberry`, `strawberry`, `cherry`, `banana`) × 3 reload cycles | Exactly `5` `change` and `5` `input` events per cycle (0 on repeat click of `strawberry`), mutual exclusion (`1` checked), `domNodeCount === 19` | `expectedChangeCount: 5`, `finalDomNodeCount: 19` in cycles 1, 2, 3 | PASS |
| Custom radio `::before` styling | `appearance: "none"`; checked `::before` `matrix(1, 0, 0, 1, 3, 3)`, unchecked `matrix(0, 0, 0, 0, 3, 3)` | `banana` (checked): `matrix(1, 0, 0, 1, 3, 3)`; `cherry` & `strawberry`: `matrix(0, 0, 0, 0, 3, 3)` | PASS |
| Timer & listener cleanup | `0` timeouts/intervals/RAFs created or active; `0` page listeners; `0` events fired after harness cleanup + `form.reset()` | `timeoutsCreated: 0`, `intervalsCreated: 0`, `rafsCreated: 0`, `pageListenersActive: 0`, `afterCount === beforeCount` | PASS |
| Errors & failed local requests | `pageErrors: []`, `failedResponses: []` | `pageErrors: []`, `failedResponses: []` | PASS |
