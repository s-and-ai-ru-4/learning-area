# Fetching Data (`fetch-start.html`)

This example is the starting point for the MDN Fetching Data tutorial. It renders a `<select id="verse-choose">` dropdown with options `Verse 1` through `Verse 4` and an empty `<pre>` and `<script>` for learners to wire up `fetch()` against `verse1.txt`–`verse4.txt`.

## Entry Point & Walkthrough

- **Entry point:** `javascript/apis/fetching-data/fetch-start.html`
- **Setup command (local HTTP server from repo root):**

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/javascript/apis/fetching-data/fetch-start.html`.

- **Expected interaction & layout observation:**
  - `body` is centered at `500px` width; `#verse-choose` renders at `350px` width with `"Verse 1"` selected initially.
  - Selecting `"Verse 3"` in `#verse-choose` updates its value to `"Verse 3"` while `<pre>` stays empty because `<script>` is intentionally unimplemented in `fetch-start.html` (compare with `fetch-finish.html`).
  - Static data files `verse1.txt`–`verse4.txt` are served from the same directory (`200 OK`).

## Automated Test

Run the Playwright walkthrough regression check:

```bash
node tests/course/r18-t057.mjs
```
