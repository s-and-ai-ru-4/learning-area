# R18-T038 — issue #25

Baseline: `21973263ba859ff3477919087b488157f9d618a6`.
`baseline.json` records the original assessment: no input elements, a visible
1280×800 canvas, and `Ball count: 25` with seed 42 and one initial frame.
Source tracing found only numeric count text assigned through `textContent`;
there is no user-text sink to repair in the assessment.

The change adds the requested isolated plain-text companion rather than
modifying unrelated canvas markup or animation. Inputs and expected outputs:
`Blue ball`, `<img src=x onerror="window.__injected = true">`, `Green ball`, and
the empty string, each rendered verbatim and replacing the previous label.
Expected: no injected elements, image requests, or handler execution.
`results.json` records actual outputs, original-canvas observations, and versions.

Run: `node tests/course/r18-t038.mjs` after setup in the example README.
`failure-path.txt` captures a forced assertion failure returning exit 1.
`unsafe-mutation.txt` captures the real regression failing if `textContent`
is temporarily replaced by `innerHTML`; the safe source is restored afterward.
The browser contexts and local server are closed after success or failure.
No hardware or permission features are involved. Remove coursework evidence
before any later upstream submission.
