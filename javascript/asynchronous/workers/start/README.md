# Workers Start Template

This is the **starting template** for the MDN
[Using Web Workers](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Async_JS/Workers)
tutorial.

## Page Elements

| Selector | Element | Purpose |
|----------|---------|---------|
| `#quota` | `<input>` | Number of primes to generate (default: 1,000,000) |
| `#generate` | `<button>` | Triggers prime-number generation |
| `#reload` | `<button>` | Reloads the page |
| `#user-input` | `<textarea>` | Demonstrates that the UI remains responsive during computation |
| `#output` | `<div>` | Displays computation results |

## Files

| File | Description |
|------|-------------|
| `index.html` | Page markup |
| `main.js` | Main script — wires up button handlers and writes output safely via `textContent` |
| `generate.js` | Worker script (to be implemented during the tutorial) |
| `style.css` | Minimal styles |

## Text-Safety (R18-T047)

All user-supplied or fixture text written to the DOM uses **`textContent`**,
which never parses its argument as HTML. This prevents Cross-Site Scripting
(XSS) attacks even when malicious markup such as
`<img src=x onerror=alert(1)>` is entered into the quota input.

A regression test is located at `tests/course/r18-t047.mjs`.

## Running the Test

```bash
# From the repository root
npm install
npx playwright install chromium
node tests/course/r18-t047.mjs
```
