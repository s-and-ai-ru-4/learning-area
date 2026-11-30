# Responsive images demo

`responsive.html` shows how to serve different images to different screens:

- `<picture>` with `<source media="...">` switches the image below and above 800px.
- `srcset` and `sizes` on a plain `<img>` let the browser pick the best file for the screen width.
- A small inline script adds fallback handling: if an image fails to load, a readable message
  (mentioning the image's `alt` text and file name) and a Retry button appear. When the image loads
  again, the message disappears. The page header also has a `background-color` so it is not blank
  if `header.jpg` fails.

## Serve it locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open <http://127.0.0.1:8000/html/multimedia-and-embedding/responsive-images/responsive.html>.

## Run the automated check

The test starts its own static server and drives Chromium with Playwright. One-time setup:

```bash
npm install
npx playwright install chromium
```

Then, from the repository root:

```bash
node tests/course/r18-t042.mjs
```

It checks three phases: a valid load, a simulated missing image (fallback shown, no JS errors), and
recovery after the image is restored. It exits with code 0 on success and non-zero on failure.
