# Baseline — R18-T057 (`javascript/apis/fetching-data/fetch-start.html`)

- **Date:** 2026-11-30
- **Page:** `javascript/apis/fetching-data/fetch-start.html`
- **Anchor:** `#verse-choose`
- **Scripts/Styles:** Inline `<style>` (`body` width `500px`, `select` width `350px`); empty inline `<script></script>`.

## Baseline Observation (Before Edits)

- `fetch-start.html` renders `<h1>Fetch starting point</h1>`, `<label for="verse-choose">Choose a verse</label>`, `<select id="verse-choose">` with 4 options (`Verse 1`–`Verse 4`, initially `"Verse 1"`), and an empty `<pre>`.
- Selecting `"Verse 3"` updates `#verse-choose` to `"Verse 3"` while `<pre>` remains empty because `fetch-start.html` is the unimplemented starter file (teaching purpose preserved).
- `verse1.txt`–`verse4.txt` are present in `javascript/apis/fetching-data/` and return `200 OK`.

## Change Made

- Preserved `fetch-start.html` unchanged to retain its teaching purpose.
- Added `javascript/apis/fetching-data/README.md` with entry point, setup command, expected interaction/layout observation, and test command.
- Added `tests/course/r18-t057.mjs` and `work/R18-T057/` evidence.
