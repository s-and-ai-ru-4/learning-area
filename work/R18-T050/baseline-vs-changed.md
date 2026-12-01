# R18-T050 Baseline vs. Changed Results

- **Target page**: `html/forms/custom-radio-styles/index.html`
- **Anchors**: `form`, `input`
- **Test script**: `tests/course/r18-t050.mjs` (`PASS: R18-T050 layout & radio selection checks passed at 360x800 and 1280x800`)

## Baseline vs. Changed Summary

`html/forms/custom-radio-styles/index.html` has no linked scripts or stylesheets and uses one inline `<style>` block. Baseline inspection at both `360×800` and `1280×800` confirmed zero horizontal overflow, zero clipped controls, proper vertical content order (`legend` -> `Cherry` -> `Banana` -> `Strawberry`), and working custom radio selection styling, so no HTML/CSS/JS edits were made to the target file.

| Metric | Baseline (360×800) | Final (360×800) | Baseline (1280×800) | Final (1280×800) |
| --- | --- | --- | --- | --- |
| `docClientWidth` | 360 | 360 | 1280 | 1280 |
| `docScrollWidth` | 360 | 360 | 1280 | 1280 |
| Horizontal overflow | 0 px | 0 px | 0 px | 0 px |
| `form` rect | `8, 8, 344×174.59` | `8, 8, 344×174.59` | `8, 8, 1264×174.59` | `8, 8, 1264×174.59` |
| `fieldset` rect | `10, 8, 340×174.59` | `10, 8, 340×174.59` | `10, 8, 1260×174.59` | `10, 8, 1260×174.59` |
| Radio sizes (`cherry`, `banana`, `strawberry`) | `20×20` (`appearance: none`) | `20×20` (`appearance: none`) | `20×20` (`appearance: none`) | `20×20` (`appearance: none`) |
| Checked `::before` `transform` (`banana`) | `matrix(1, 0, 0, 1, 3, 3)` | `matrix(1, 0, 0, 1, 3, 3)` | `matrix(1, 0, 0, 1, 3, 3)` | `matrix(1, 0, 0, 1, 3, 3)` |
| Unchecked `::before` `transform` | `matrix(0, 0, 0, 0, 3, 3)` | `matrix(0, 0, 0, 0, 3, 3)` | `matrix(0, 0, 0, 0, 3, 3)` | `matrix(0, 0, 0, 0, 3, 3)` |
| Radio selection events (`input` & `change`) | N/A | `["cherry", "banana", "strawberry", "banana"]` | N/A | `["cherry", "banana", "strawberry", "banana"]` |
| `pageerror`s | 0 | 0 | 0 | 0 |
