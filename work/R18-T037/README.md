# R18-T037 — issue #24

Baseline source: `21973263ba859ff3477919087b488157f9d618a6`.
The existing page serializes GET fields correctly; no source change is needed.
`baseline.json` records the executed browser walkthrough before adding the README.
The same check passes after documentation, as recorded in `results.json`.

Inputs: greeting `Hello & welcome`, recipient `Khushal Dangar`.
Expected and actual: `GET http://example.com/?say=Hello+%26+welcome&to=Khushal+Dangar`,
no body, and the two original values after query decoding. The automated response
is explicitly a local fixture; it does not claim example.com is an echo server.
The screenshot shows the exact filled fields, labels, and submit button described
by the walkthrough. Computed form/label widths and input float are asserted.

Run: `node tests/course/r18-t037.mjs` after setup in the example README.
The forced assertion command in `failure-path.txt` returns exit 1 and still stops
the server and browser. No permission or hardware-dependent feature is involved.
Remove this evidence directory before a later upstream submission.
