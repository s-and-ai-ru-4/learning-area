# R18-T047 — Baseline Report

## Page Under Test

`javascript/asynchronous/workers/start/index.html`

## Description

This page is the **starting template** for the MDN "Using Web Workers" tutorial.
It contains:

| Element | Selector | Purpose |
|---------|----------|---------|
| Input | `#quota` | Number of primes to generate (default `1000000`) |
| Button | `#generate` | Triggers prime generation |
| Button | `#reload` | Reloads the page |
| Textarea | `#user-input` | Demonstrates UI responsiveness during computation |
| Div | `#output` | Displays generated output |

### Source files

- **index.html** – static markup with the five anchored elements listed above.
- **main.js** – **empty** (students fill this in during the tutorial).
- **generate.js** – **empty**.
- **style.css** – minimal styling (`textarea { display:block; margin:1rem 0; }`).

## Baseline Observations

1. **No JavaScript behaviour**: Because `main.js` is empty, clicking the
   buttons does nothing and no text is ever written to `#output`.
2. **No XSS risk in baseline**: With no script logic, there is no path for
   user input to be rendered as HTML. The textarea safely stores its value
   as a DOM property, which is never parsed as markup.
3. **Potential risk**: When a student implements `main.js`, they might use
   `innerHTML` to write the quota value or computation results into `#output`,
   which would open an XSS vector if the quota input contains a payload like
   `<img src=x onerror=alert(1)>`.

## Conclusion

The baseline page is **safe by omission** (no JS runs). To future-proof the
template and serve as a reference implementation, a minimal safe `main.js`
using `textContent` is provided alongside a regression test that proves HTML
payloads are never rendered as parsed markup.
