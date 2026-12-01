# R18-T055 Baseline vs. Changed & Expected vs. Actual Results

- **Target page**: `javascript/apis/document-manipulation/dom-example.html`
- **Anchors**: `img`, `a`
- **Test script**: `tests/course/r18-t055.mjs` (`PASS: R18-T055 deterministic DOM, layout, and external request stubbing checks passed across two fresh contexts`)

## Baseline vs. Changed Results

`javascript/apis/document-manipulation/dom-example.html` already loads purely from local files (`dom-example.html` and `dinosaur.png`), makes zero external requests on load, and uses no clock or randomness. Therefore, the target file was left untouched to preserve its MDN DOM-manipulation teaching purpose, while `tests/course/r18-t055.mjs` enforces full determinism (locked viewport, DPR, locale, timezone, paused clock, deterministic PRNG, local image/font verification, and external-request route blocking/stubbing across two fresh contexts).

| Metric | Baseline (Run 1 vs Run 2) | Test Harness (Context 1 vs Context 2) |
| --- | --- | --- |
| Requests on page load | `["/dom-example.html", "/dinosaur.png"]` | `["/dom-example.html", "/dinosaur.png"]` |
| External requests on load | `[]` | `[]` (all non-local requests blocked/stubbed) |
| Image fixture (`img`) | `dinosaur.png` (`240×210`, `complete: true`) | `dinosaur.png` (`240×210`, `complete: true`) |
| Anchor (`a`) | `https://www.mozilla.org/` (`Mozilla homepage`, `201.72, 238, 119.52×18`) | Same + clicking `a` resolves to deterministic stub `"Stubbed External Target"` |
| Fonts / typography | `Times`, `16px`, `fontCount: 0` | `Times`, `16px`, `fontCount: 0` (exact match after `document.fonts.ready`) |
| Clock (`nowIso`) | N/A | Frozen at `2026-01-01T00:00:00.000Z` in both contexts |
| Uncaught `pageerror`s | 0 | 0 |

## Expected vs. Actual Results (from `node tests/course/r18-t055.mjs`)

| Check | Expected | Actual | Status |
| --- | --- | --- | --- |
| Local-only load & blocked external requests | Only `/dom-example.html` and `/dinosaur.png` fetched; `0` external requests on load | `localRequests: ["/dom-example.html", "/dinosaur.png"]`, `blockedExternalRequests: []` on load | PASS |
| Locked fixtures (`viewport`, `clock`, `fonts`, `img`, `a`) | `1280×800`, `dpr: 1`, `nowIso: "2026-01-01T00:00:00.000Z"`, `dinosaur.png` `240×210`, `a[href="https://www.mozilla.org/"]` | Exact values verified in both contexts | PASS |
| External anchor click stubbing | Clicking `a` hits deterministic local navigation stub without touching public internet | `blockedExternalRequestsAfterClick: ["https://www.mozilla.org/"]`, `stubbedTitle: "Stubbed External Target"` | PASS |
| Cross-context determinism | `context1.domState` === `context2.domState` and `context1.computedLayout` === `context2.computedLayout` | `deepStrictEqual` passed for `domState`, `computedLayout`, `localRequests`, and `blockedExternalRequestsAfterClick` | PASS |
| Errors & cleanup | `pageErrors: []`, `failedLocalResponses: []`, browser/server closed cleanly | `pageErrors: []`, `failedLocalResponses: []`, exited `0` | PASS |
