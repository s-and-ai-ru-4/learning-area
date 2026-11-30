# R18-T048 – Results: Motion & Focus Preferences

## Page Under Test

`javascript/building-blocks/functions/conflict.html`

## Test Execution Summary

| Phase | Description | Result |
|-------|-------------|--------|
| 1 | Default motion – verify content visible, no animations | ✅ PASS |
| 2 | `prefers-reduced-motion: reduce` – content still visible | ✅ PASS |
| 3a | Keyboard focus @ 1280×800 (desktop) | ✅ PASS |
| 3b | Keyboard focus @ 375×667 (mobile) | ✅ PASS |

## Phase 1 – Default Motion

- **`<p>My body</p>`** is rendered and visible.
- Computed `animationName`: `none` — no CSS animations present.
- Computed `animationDuration`: `0s` — confirms no animation.
- Computed `transitionDuration`: `0s` — no CSS transitions present.
- **Page errors:** `SyntaxError` from `const name` redeclaration — this is
  **expected behavior** for this naming-conflict demo.

## Phase 2 – Reduced Motion Emulation

- `prefers-reduced-motion: reduce` is active (confirmed via `matchMedia`).
- `<p>My body</p>` remains visible and unchanged.
- No visual difference — the page has no motion to reduce.
- **Conclusion:** Information and controls remain fully usable under reduced-motion.

## Phase 3 – Keyboard Focus

### Desktop (1280×800)
- Tabbing through the page; focus lands on available elements.
- Browser default focus ring is preserved (no `outline: none` overrides).
- Minimal focusable elements on this static page.

### Mobile (375×667)
- Same behavior — focus indicators visible at mobile width.
- Layout remains usable; no overflow or clipping of focus indicators.

## Expected vs. Unexpected Errors

| Error Type | Expected? | Notes |
|------------|-----------|-------|
| `SyntaxError: Identifier 'name' has already been declared` | ✅ Yes | Demo purpose: show JS naming conflicts |
| Other page errors | ❌ No | None observed |

## Conclusion

The page is a static, non-animated HTML page whose purpose is to demonstrate
JavaScript naming conflicts. All motion and focus preference checks pass:

- **Reduced-motion:** No motion exists, so no degradation occurs.
- **Keyboard focus:** Browser default focus indicators are preserved; no custom
  CSS removes or hides them.
- **Page errors:** Only the expected `const` redeclaration error occurs.

Detailed JSON results are available in `work/R18-T048/results.json`.
