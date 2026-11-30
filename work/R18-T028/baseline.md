# Baseline — R18-T028 (`tools-testing/cross-browser-testing/automation/index.html`)

- **Date:** 2026-11-30
- **Student:** Shubham Vishal Agrawal (2601010346)
- **Task:** R18-T028 (Keep fixture text as text: tools-testing/cross-browser-testing/automation)
- **Page:** `tools-testing/cross-browser-testing/automation/index.html`
- **Source anchors:** The main rendered content region (`body > p`)
- **Linked Stylesheets:** `style.css`
- **Linked Scripts:** `main.js`

## Baseline Observation (Before Edits)

- `index.html` demonstrates cross-browser testing automation and arrow function syntax.
- `main.js` loops through an array `['Chris', 'Bob', 'Mark', 'Paul']` and renders each item to a newly created paragraph element via `elem.textContent = (i + 1) + '. ' + e;`.
- The page contains no text inputs (`<input type="text">` or `<textarea>`) allowing user/fixture string entries to be entered or tested dynamically.
- `elem.textContent` safely treats the fixture values as plain text without parsing them as HTML.

## Change Made

- Preserved `index.html`, `main.js`, and `style.css` unchanged to retain the teaching purpose of the original automation tutorial.
- In accordance with task guidance (*"If the example has no text input, add a small isolated text-rendering companion example instead of changing unrelated markup."*), added `tools-testing/cross-browser-testing/automation/text-rendering.html` as a companion example demonstrating safe user/fixture plain-text rendering via `textContent`.
- Added `tools-testing/cross-browser-testing/automation/README.md` documenting local serving and the automated Playwright check.
- Added `tests/course/r18-t028.mjs` verifying safe text rendering across `index.html` and `text-rendering.html`, testing payloads with embedded `<script>`, `<img>`, and `<svg>` handlers, and validating that 0 child elements are injected and 0 handlers are executed.
