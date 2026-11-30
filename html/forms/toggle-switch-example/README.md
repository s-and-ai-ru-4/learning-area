# Toggle switch example

`index.html` styles a native `<input type="checkbox" id="power">` as a custom toggle switch with `On`/`Off` label states, a visible `:focus-visible` keyboard focus outline, and `@media (prefers-reduced-motion: reduce)` support.

## Serve it locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open <http://127.0.0.1:8000/html/forms/toggle-switch-example/index.html>.

## Run the automated check

The test starts its own static server and drives Chromium with Playwright. One-time setup:

```bash
npm install
npx playwright install chromium
```

Then, from the repository root:

```bash
node tests/course/r18-t039.mjs
```

It verifies `prefers-reduced-motion: reduce` disables toggle transitions while preserving `0.4s` transitions under `no-preference`, checks keyboard `Tab` focus visibility and `Space` toggling at desktop (`1000x800`) and mobile (`375x800`) widths, and rejects unexpected page/console errors. Exits `0` on pass and non-zero on failure.
