# HTML text formatting starter demo

`text-start.html` is the unformatted starter document for MDN's HTML text fundamentals lesson (paired with `text-complete.html`). It contains raw recipe text with no scripts, external stylesheets, or remote assets.

## Serve it locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open <http://127.0.0.1:8000/html/introduction-to-html/html-text-formatting/text-start.html>.

## Run the automated check

The test starts its own static server and drives Chromium with Playwright. One-time setup:

```bash
npm install
npx playwright install chromium
```

Then, from the repository root:

```bash
node tests/course/r18-t044.mjs
```

It launches two separate fresh browser contexts with locked viewport/locale/timezone, an explicit local font/style fixture, and external-network blocking, then asserts both contexts produce identical DOM state and computed layout with zero unexpected errors. Exits `0` on pass and non-zero on failure.
