# R18-T034 — issue #21

Baseline: `21973263ba859ff3477919087b488157f9d618a6`.
`baseline.txt` is the captured pre-change check (exit 1). Repeated initialization
already kept one form handler, but the second search left four player objects,
four simulated timers, and four simulated message listeners active; expected two.

The change retains player references and calls the public `destroy()` API before
replacing results (and when a player is unplayable). It also makes the generated
video ID local. Inputs: initialize twice; submit `cats`, then `dogs`; clear results.
Expected: two requests total, two current result nodes, and zero resources after
cleanup. `results.json` records actual assertions and tool versions.

Run: `node tests/course/r18-t034.mjs` after the setup in the example README.
`COURSE_FORCE_FAILURE=1 node tests/course/r18-t034.mjs` must exit 1; it exercises
the same cleanup path after an intentional assertion failure.
Only local fixture behavior is claimed; no live YouTube integration was tested.
Remove this coursework evidence directory before any later upstream submission.
