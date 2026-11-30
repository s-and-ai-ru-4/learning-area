# JavaScript Building Blocks – Functions: Naming Conflicts

## Overview

This directory contains the **conflict demo** from the
[MDN Learning Area – Functions](https://developer.mozilla.org/en-US/docs/Learn/JavaScript/Building_blocks/Functions)
module. It demonstrates what happens when two JavaScript files declare the same
identifier in the global scope.

## Files

| File | Purpose |
|------|---------|
| `conflict.html` | Main HTML page — loads both scripts and calls `greeting()` |
| `first.js` | Declares `const name = 'Chris'` and defines `greeting()` |
| `second.js` | Declares `const name = 'Zaptec'` and redefines `greeting()` |
| `icons/` | Icon assets for the page |

## How It Works

1. `conflict.html` loads `first.js`, which declares `const name = 'Chris'` and
   defines a `greeting()` function.
2. It then loads `second.js`, which attempts to declare `const name = 'Zaptec'`
   in the same global scope, causing a **`SyntaxError`** because `const` does
   not allow redeclaration.
3. The inline `<script>` calls `greeting()`, which may or may not execute
   depending on how the browser handles the earlier error.

## Key Takeaway

Using `const` (or `let`) in the global scope across multiple script files can
lead to redeclaration errors. This demo illustrates why modules, closures, or
proper scoping strategies are important in JavaScript.

## Running Locally

```bash
# From the repository root
python3 -m http.server 8080
# Then open http://localhost:8080/javascript/building-blocks/functions/conflict.html
```

## Accessibility Tests

Task **R18-T048** tests this page for:
- `prefers-reduced-motion` compatibility (the page has no animations)
- Keyboard focus indicator visibility at desktop and mobile widths

See `tests/course/r18-t048.mjs` for the full test script.
