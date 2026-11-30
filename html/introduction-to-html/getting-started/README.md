# Getting started example

`index.html` provides the foundational HTML starter page demonstrating a minimal, valid HTML5 document structure with a responsive `<meta name="viewport" content="width=device-width">` tag, document title, and a rendered paragraph (`<p>This is my page</p>`).

## Serve it locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open <http://127.0.0.1:8000/html/introduction-to-html/getting-started/index.html>.

## Run the automated check

The test starts its own static server and drives Chromium with Playwright. One-time setup:

```bash
npm install
npx playwright install chromium
```

Then, from the repository root:

```bash
node tests/course/r18-t032.mjs
```

It validates responsive layout protection at two specified widths (360×800 mobile and 1280×800 desktop):
- Confirms the document root and body do not experience unintended horizontal overflow (`scrollWidth <= clientWidth`).
- Confirms the main rendered content region (`<p>This is my page</p>`) has non-zero dimensions, is fully contained within horizontal viewport bounds, has visible computed styling, and preserves identical text and document structure across viewports.
- Confirms there are no clipped controls or unexpected horizontal scroll containers.
- Rejects unexpected page/console/network errors.
- Includes a failure-mode assertion check proving that intentional layout overflow triggers a non-zero exit code.
