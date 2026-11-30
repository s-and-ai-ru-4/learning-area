# Cross-browser testing automation example

This directory contains code demonstrating automated cross-browser testing using Babel, Gulp, Selenium, and browser test automation workflows:

- `index.html` & `main.js`: Demonstrates rendering array elements dynamically into the DOM using arrow function syntax and safe plain-text node assignment via `textContent`.
- `text-rendering.html`: An isolated safe text-rendering companion example that accepts arbitrary user or fixture input (including HTML tags, scripts, and image tags) and renders them strictly as plain text using `textContent`, preventing script injection and unwanted markup parsing.

## Serve it locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then visit:
- <http://127.0.0.1:8000/tools-testing/cross-browser-testing/automation/index.html>
- <http://127.0.0.1:8000/tools-testing/cross-browser-testing/automation/text-rendering.html>

## Run the automated check

The test starts an ephemeral static HTTP server and runs Playwright in Chromium:

```bash
node tests/course/r18-t028.mjs
```

The test validates:
1. **`index.html` baseline:** Verifies the dynamic paragraph elements are rendered safely via `textContent` and flex layout is preserved.
2. **Safe text-rendering companion (`text-rendering.html`):** Tests markup-heavy strings (such as `<img src=x onerror="window.__xss=true"> & <b>bold</b>` and `<script>window.__xss=true</script>`), verifying that:
   - The test string appears strictly as text (`output.textContent === payload`).
   - 0 child elements are injected (`output.childElementCount === 0`).
   - 0 script or event handlers are executed (`window.__xss === undefined`).
3. **Deliberate failure detection:** Ensures that unsafe rendering (such as assigning via `innerHTML`) triggers an assertion failure.
4. **Non-zero exit:** Verifies `COURSE_FORCE_FAILURE=1` exits non-zero on failure.
