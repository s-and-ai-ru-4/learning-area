# Custom Media Controls (OOJS)

This example demonstrates building object-oriented custom controls for multiple `<audio>` and `<video>` elements in `index.html` and `main.js`.

## Safe Text Rendering Notes

- `main.js` sets all button and timer labels (`Play`, `Pause`, `Stop`, `Rwd`, `Fwd`, `00:00`) using `textContent`, never `innerHTML`.
- Because `index.html` has no user text input, `text-preview.html` is provided as an isolated companion example demonstrating safe plain-text rendering of arbitrary user input via `textContent`.

## Run & Test

Start a local HTTP server from the repository root:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/accessibility/multimedia/custom-controls-OOJS/index.html` (or `text-preview.html` for the isolated text-rendering companion).

Run the automated Playwright regression test:

```bash
node tests/course/r18-t058.mjs
```
