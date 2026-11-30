# R18-T039 baseline

URL: http://127.0.0.1:<port>/html/forms/toggle-switch-example/index.html

## Files inspected
- `html/forms/toggle-switch-example/index.html`: custom CSS toggle switch (`#power` checkbox + `<label for="power">` with `.on`/`.off` spans). No external scripts or stylesheets.

## Observed baseline behavior
- Keyboard focus: `Tab` focuses `#power`, but `input:focus` only applies `outline: 1px dotted black` against a `2px solid black` border with `outline-offset: 0px` (low visibility).
- Reduced motion (`prefers-reduced-motion: reduce`): no `@media (prefers-reduced-motion: reduce)` rule exists, so `#power` and `#power::before` still report `transition-duration: 0.4s` instead of `0s`.
- Interaction: `Space` toggles `#power.checked` and flips `.on`/`.off` opacity (`0` / `1`) and background color (`#eee` / `#ffaa00`).
