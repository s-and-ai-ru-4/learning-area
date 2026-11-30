# Custom OOJS media controls demo

`index.html` + `main.js` + `../custom-controls.css` replace native browser controls on `<audio>` and `<video>` elements with custom `PlayerController` button bars (`Play`, `Stop`, `Rwd`, `Fwd`, and time readout) while keeping fallback `<a>` download links inside the media elements.

## Serve it locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open <http://127.0.0.1:8000/accessibility/multimedia/custom-controls-OOJS/index.html>.

## Run the automated check

The test starts its own static server and drives Chromium with Playwright. One-time setup:

```bash
npm install
npx playwright install chromium
```

Then, from the repository root:

```bash
node tests/course/r18-t040.mjs
```

It verifies:
1. The unmodified page removes native `controls`, renders `.controls` (`480px` player width, `36px` bar height), preserves fallback `<a>` links, and toggles `Play`/`Pause`/`Stop` cleanly with zero unexpected errors.
2. A temporary `context.route` fixture mutation breaking `playPauseBtn.onclick` fails the same behavioral assertion for the intended reason without modifying repository source files.

It exits with code `0` on pass and non-zero on failure.
