# Bouncing Balls — Canvas API Introduction

This directory contains the MDN Learning Area **bouncing balls** demo, which
introduces the HTML Canvas API and JavaScript animation patterns.

## Files

| File | Description |
|------|-------------|
| `bouncing-balls.html` | HTML entry point with `<canvas>` and `<h1>` |
| `style.css` | Full-viewport styles, hidden overflow, ghostly heading |
| `main.js` | Ball constructor, draw/update/collision methods, animation loop |

## Quick Start

No build tools are required. Serve the repository root over HTTP and open the
page in a browser:

```bash
# From the repository root
python3 -m http.server 8000
# Open http://localhost:8000/javascript/apis/introduction/bouncing-balls.html
```

## What You Should See

1. **Full-viewport black canvas** — The canvas element is sized to
   `window.innerWidth × window.innerHeight`.
2. **25 bouncing balls** — Randomly sized (10–20 px), randomly colored circles
   that move and bounce off the edges.
3. **Collision color change** — When two balls overlap, both change to a new
   random RGB color.
4. **Trailing effect** — Each frame draws a semi-transparent black rectangle,
   producing motion trails.
5. **Heading** — "bouncing balls" appears in the top-right corner as a white
   glow (transparent text with `text-shadow`).

## How It Works

### Entry Point

`bouncing-balls.html` loads `style.css` for layout and `main.js` for all logic.
There is no framework — everything is vanilla JavaScript.

### Canvas Setup (`main.js` lines 1–7)

```js
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const width = (canvas.width = window.innerWidth);
const height = (canvas.height = window.innerHeight);
```

### Ball Constructor (`main.js` lines 23–36)

Each `Ball` has random `size`, `x`/`y` position, `velX`/`velY` velocity, and
`color`. A guard loop ensures at least one velocity component is non-zero.

### Animation Loop (`main.js` lines 99–115)

```js
function loop() {
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(0, 0, width, height);

  while (balls.length < 25) {
    const ball = new Ball();
    balls.push(ball);
  }

  for (const ball of balls) {
    ball.draw();
    ball.update();
    ball.collisionDetect();
  }

  requestAnimationFrame(loop);
}
```

### Collision Detection (`main.js` lines 72–91)

Uses Euclidean distance between ball centres; when distance < sum of radii,
both balls receive a new random color.

## Automated Test

An automated Playwright walkthrough test lives at:

```
tests/course/r18-t046.mjs
```

Run it with:

```bash
node tests/course/r18-t046.mjs
```

The test verifies:

- Canvas is visible
- Heading text is correct
- Canvas dimensions match the viewport
- 25 balls are created
- No uncaught JavaScript errors

Results are written to `work/R18-T046/results.json`.
