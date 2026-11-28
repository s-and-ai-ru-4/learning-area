# Bouncing balls assessment and plain-text companion

From the repository root, run `node tests/course/server.mjs`.

- Original canvas assessment:
  <http://127.0.0.1:8000/javascript/oojs/assessment/index.html>.
  Move the white circle with W/A/S/D to consume balls.
- Isolated label companion:
  <http://127.0.0.1:8000/javascript/oojs/assessment/text-rendering.html>.
  Enter a label and click **Show label** to display exactly that text.

The original assessment has no user text input. Its generated ball-count text
flows from numeric `count` into `para.textContent` in `main.js`. Canvas drawing
uses generated positions and colors. The companion demonstrates the separate
flow `#ball-label.value` → `#rendered-text.textContent`; it never treats a label
as HTML. There is no rich-HTML input contract. The canvas example is unchanged.

## Regression check

```sh
npm ci --prefix tests/course
npx --prefix tests/course playwright install chromium
node tests/course/r18-t038.mjs
```

The command starts/stops its own server and browser. One fresh context uses a
seeded random fixture and freezes animation after the initial drawn frame to
check the original 1280×800 canvas and `Ball count: 25`. A separate context tests
the companion with normal text, replacement text, an empty string, and:

```text
<img src=x onerror="window.__injected = true">
```

The complete string must appear literally as text, with no child elements,
image requests, or executed handler. Repeated submissions replace the output.
Unexpected browser exceptions and assertion failures return a nonzero status.
