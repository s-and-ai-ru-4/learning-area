# R18-T046 — Baseline: Bouncing Balls Canvas Demo

## Page Under Test

`javascript/apis/introduction/bouncing-balls.html`

## Overview

The bouncing-balls demo is a classic MDN Learning Area example that demonstrates
the Canvas API combined with JavaScript constructor-function patterns, animation
via `requestAnimationFrame`, and simple collision detection.

## Source Files

| File | Purpose |
|------|---------|
| `bouncing-balls.html` | Entry point — includes a `<canvas>` element, an `<h1>` heading, and loads `style.css` + `main.js` |
| `style.css` | Resets margins, hides overflow on `<body>`, and styles the `<h1>` with transparent color and white text-shadow |
| `main.js` | Creates 25 `Ball` objects using a constructor function, draws them on the canvas in an animation loop, and implements collision detection that changes ball colors |

## Baseline Behavior

### Entry Point

Open `bouncing-balls.html` in a browser. No build step or server configuration
is required beyond serving the files over HTTP.

### Setup Command

```bash
python3 -m http.server 9846
# Then open http://127.0.0.1:9846/javascript/apis/introduction/bouncing-balls.html
```

### Expected Observations

1. **Canvas fills the viewport** — `main.js` sets `canvas.width = window.innerWidth`
   and `canvas.height = window.innerHeight`, so the canvas always matches the
   browser viewport dimensions.

2. **Heading** — An `<h1>` element reading "bouncing balls" is positioned at the
   top-right corner with a transparent fill and white text-shadow, making it
   appear as a subtle glow effect over the dark canvas.

3. **25 animated balls** — The `loop()` function populates the global `balls`
   array until it contains 25 `Ball` instances. Each ball:
   - Has a random size (10–20 px radius), position, velocity, and color.
   - Bounces off the canvas edges (boundary collision).
   - Changes color when it overlaps with another ball (inter-ball collision).

4. **Continuous animation** — `requestAnimationFrame(loop)` keeps the scene
   re-drawing. A semi-transparent black rectangle is drawn each frame, creating
   a trailing-fade visual effect.

5. **No external dependencies** — The demo is fully self-contained with vanilla
   JavaScript, HTML, and CSS.

### Potential Regressions

- Canvas not rendering if JavaScript is blocked.
- Ball count differing from 25 if the `while` loop guard is changed.
- Layout breaking if CSS margin reset is removed (scroll bars would appear).
- Text-shadow heading becoming invisible if the CSS `color` property changes.
