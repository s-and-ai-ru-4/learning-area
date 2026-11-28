# R18-T035 — issue #22

Baseline source: `21973263ba859ff3477919087b488157f9d618a6`.
`baseline.json` records the unmodified page at 1280×800 with an empty local
Google Fonts stylesheet, modeling an offline font service: the correct heading,
five paragraphs, and 800px body render, but no web font faces are loaded.
No production defect was manufactured and no production source was changed.

The added regression supplies explicit local WOFF fixtures, preserving the
example's CSS family names. Expected: two loaded font faces, eight content
elements, and identical DOM text and computed geometry in two fresh contexts.
`results.json` contains both complete snapshots and tool versions. The fixtures
use existing repository assets; no new font binaries or third-party font
requests are needed. Geometry equality is tested within the recorded Chromium
version, not asserted to be identical across every browser release.

Run the setup in `css/web-fonts/README.md`, then `node tests/course/r18-t035.mjs`.
The forced assertion command in `failure-path.txt` exits 1 and cleans up normally.
Remove this coursework evidence before any later upstream submission.
