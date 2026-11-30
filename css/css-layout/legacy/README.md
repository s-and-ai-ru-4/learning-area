# Legacy CSS Layout — Skeleton Grid (`html-skeleton-finished.html`)

This example demonstrates a 12-column float-based grid using `normalize.css` and `skeleton.css` in `html-skeleton-finished.html`.

## Main Visible Behavior

- `.container` (`max-width: 960px`) holds two `.row` elements:
  - Row 1 renders 12 `.one.column` cells (`1`–`12`) side-by-side on a single horizontal row at desktop width (`1280px`).
  - Row 2 renders 4 proportional columns (`.one.column`, `.six.columns`, `.three.columns`, `.two.columns`, numbered `13`–`16`) side-by-side on the second row.
- Breaking the `.column, .columns` float/width rule causes columns to stack vertically instead of forming a horizontal grid.

## Run & Test

Start a local HTTP server from the repository root:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/css/css-layout/legacy/html-skeleton-finished.html`.

Run the automated Playwright regression test (verifies both the correct page and a temporary broken-grid fixture):

```bash
node tests/course/r18-t060.mjs
```
