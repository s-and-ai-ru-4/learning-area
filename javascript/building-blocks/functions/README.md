# Function scope and conflicts demo

`conflict.html` demonstrates what happens when two scripts (`first.js` and `second.js`) declare the same top-level `const name` and `greeting()` function in the global scope: `second.js` throws `SyntaxError: Identifier 'name' has already been declared`, so `first.js`'s `greeting()` remains active.

## Serve it locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open <http://127.0.0.1:8000/javascript/building-blocks/functions/conflict.html>.

## Run the automated check

The test starts its own static server and drives Chromium with Playwright. One-time setup:

```bash
npm install
npx playwright install chromium
```

Then, from the repository root:

```bash
node tests/course/r18-t043.mjs
```

It verifies:
1. Baseline DOM rendering (`<p>My body</p>`), single initial `alert()`, and only the expected `second.js` `SyntaxError` (rejecting any unexpected `pageerror` or `console.error`).
2. Repeated `greeting()` calls and repeated style/demo toggles in an isolated harness produce exactly one intended update per trigger with no duplicated DOM nodes, active timers, or listeners after cleanup.

It exits with code `0` on success and non-zero on failure.
