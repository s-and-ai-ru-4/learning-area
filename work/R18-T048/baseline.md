# R18-T048 – Baseline: Motion & Focus Preferences

## Page Under Test

`javascript/building-blocks/functions/conflict.html`

## Page Description

This page demonstrates JavaScript naming conflicts. It loads two script files
(`first.js` and `second.js`) that both declare `const name` in the global scope,
intentionally producing a `SyntaxError` due to `const` redeclaration. A call to
`greeting()` follows, which may or may not execute depending on the error.

The rendered content is a single `<p>My body</p>` paragraph.

## Motion Baseline

| Property               | Value                              |
|------------------------|------------------------------------|
| CSS animations         | **None** – no `@keyframes` or `animation` properties |
| CSS transitions        | **None** – no `transition` properties |
| JavaScript animations  | **None** – no `requestAnimationFrame`, GSAP, etc. |
| Scroll-based effects   | **None**                           |
| `prefers-reduced-motion` media query | **Not used** – page has no motion to reduce |

**Conclusion:** The page is entirely static. Emulating
`prefers-reduced-motion: reduce` has no observable effect because there is no
motion to suppress.

## Keyboard Focus Baseline

| Property                   | Value                                     |
|----------------------------|-------------------------------------------|
| Focusable elements         | Minimal – no links, buttons, or form controls |
| Custom focus styles        | **None** – relies on browser defaults     |
| `outline: none` overrides  | **None** – browser default focus ring preserved |
| Focus order                | Standard DOM order                        |

**Conclusion:** The page has no interactive elements beyond the document itself.
Browser-default focus indicators are preserved (no `outline: none` overrides).

## Expected Page Errors

The page throws a `SyntaxError` because `const name` is declared in both
`first.js` and `second.js` in the global scope. This is the **intended behavior**
of the demo — it shows what happens when JavaScript naming conflicts occur.

## Test Strategy

1. Verify content (`<p>My body</p>`) is visible under default and reduced-motion
2. Confirm no CSS animation/transition properties are present
3. Verify keyboard focus indicators at desktop (1280×800) and mobile (375×667) widths
4. Handle the expected `const` redeclaration error without failing the test
5. Auto-dismiss any alert dialogs from `greeting()`
