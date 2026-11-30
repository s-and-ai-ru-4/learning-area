# HTML Tables — Basic (`blank-template.html`)

This example introduces the minimal HTML table starter template (`blank-template.html`) paired with `minimal-table.css`, which styles `table`, `th`, `td`, `caption`, and zebra-striped rows (`tr:nth-child(even/odd) td`).

## Feature & Fallback Notes

- `minimal-table.css` uses `border-collapse: collapse` and CSS Color Level 4 space-separated `rgb(R G B)` values.
- Legacy comma-separated `rgb(R, G, B)` fallbacks are included before space-separated `rgb(R G B)` declarations so older CSS parsers fall back cleanly without pretending unsupported syntax works.
- Any runtime feature check (e.g., `CSS.supports`) keeps unsupported behavior explicit rather than polyfilling or faking native APIs.

## Run & Test

Start a local HTTP server from the repository root:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/html/tables/basic/blank-template.html`.

Run the automated Playwright regression test (starts and stops its own local HTTP server):

```bash
node tests/course/r18-t056.mjs
```
