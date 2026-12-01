# R18-T052 Baseline vs. Changed Results

- **Target page**: `accessibility/assessment-start/assessment-files/index.html`
- **Anchors**: `#name`, `#comment`
- **Test script**: `tests/course/r18-t052.mjs` (`PASS: R18-T052 layout & interaction checks passed at 360x800 and 1280x800`)

## Baseline vs. Changed Summary

| Metric | Baseline (360×800) | Changed (360×800) | Baseline (1280×800) | Changed (1280×800) |
| --- | --- | --- | --- | --- |
| `docClientWidth` | 360 | 360 | 1280 | 1280 |
| `docScrollWidth` (collapsed) | 1024 | 360 | 1280 | 1280 |
| Horizontal overflow (collapsed) | **664 px** | **0 px** | 0 px | 0 px |
| `docScrollWidth` (expanded `#name`, `#comment`) | 1024 | 360 | 1280 | 1280 |
| Horizontal overflow (expanded) | **664 px** | **0 px** | 0 px | 0 px |
| Elements overflowing viewport | 59 | 0 | 0 | 0 |
| `table` layout / scroll | 638.58 px wide (overflowing page) | 328 px client / 357 px scroll (`overflow-x: auto`) | 638.58 px (`visible`) | 639 px (`visible`) |
| `.nav` height / layout | 70.47 px (1024 px wide) | 92 px (wrapped links + search bar inside 360 px) | 70.47 px | 70.47 px |
| `article` vs `.secondary` order | Side-by-side in 1024 px overflow | Stacked vertically (`article` bottom 2050.45 ≤ `secondary` top 2060.45) | Side-by-side (`article` right 826.58 ≤ `secondary` left 836.58) | Side-by-side (`article` right 826.58 ≤ `secondary` left 836.58) |
| `#name` width / right edge | 502.08 px / 628.58 px (overflows 360 px) | 308 px / 334 px (fits inside 360 px) | 502.08 px / 756.58 px | 502.08 px / 756.58 px |
| `#comment` width / right edge | 486.53 px / 628.58 px (overflows 360 px) | 308 px / 334 px (fits inside 360 px) | 486.53 px / 756.58 px | 486.53 px / 756.58 px |
| Submit button (`scrollWidth` / `clientWidth`) | 186 / 186 (right 442.06 > 360) | 150 / 150 (right 255 ≤ 360) | 186 / 186 | 186 / 186 |
| `pageerror`s | 0 | 0 | 0 | 0 |
| Comment submission count | 2 | 2 | 2 | 2 |

## Defects Found in Baseline & CSS Fixes Applied

1. **Unintended horizontal overflow on `360×800`**: `body` had `min-width: 1024px`, forcing a `1024px` layout on a `360px` viewport (`664px` overflow). Added `@media (max-width: 1023px)` setting `body { width: 100%; min-width: 0; }`.
2. **Oversized media**: `img` (`500px` natural width) and `audio` (`width: 500px`) had no `max-width: 100%`. Added `max-width: 100%` to `img, audio` and `height: auto` to `img`.
3. **Header & navigation clipping/overflow**: `div[class="nav"]` had fixed `height: 50px` and single-row flex layout; stacked `.nav` vertically under `@media (max-width: 1023px)` with `height: auto`, wrapped `ul` items, and `min-width: 0` on `.search input[type="search"]`. Adjusted `font[size="7"]` to `display: block; font-size: 3rem;` under `1023px`.
4. **Two-column `main` squeeze on narrow screens**: Stacked `main` vertically (`flex-direction: column`) under `@media (max-width: 1023px)`, keeping `<article>` before `.secondary` and setting `min-width: 0`.
5. **Wide 6-column table on `360×800`**: Enabled intentional horizontal scroll region on `table` (`display: block; overflow-x: auto; max-width: 100%;`) under `@media (max-width: 767px)`.
6. **Comment form (`#name`, `#comment`, submit button) overflow/clipping**: Stacked `.comment-form .flex-pair` and `.comment-container li` vertically under `@media (max-width: 767px)`, set `width: 100%; min-width: 0; box-sizing: border-box;` on `.comment-form input`, and `width: auto; min-width: 150px; padding: 0 1.6rem;` on `.comment-form input[type="submit"]`.

All intentional accessibility-teaching markup in `index.html` (`<font>`, `<div class="nav">`, `<div class="show-hide">`, `<td>` in `<thead>`, missing `alt`, missing `<label>`) and behavior in `main.js` were left untouched.
