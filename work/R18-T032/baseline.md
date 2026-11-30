# Baseline — R18-T032 (`html/introduction-to-html/getting-started/index.html`)

- **Date:** 2026-11-30
- **Student:** Shubham Vishal Agrawal (2601010346)
- **Task:** R18-T032 (Protect the layout at two widths: html/introduction-to-html/getting-started)
- **Page:** `html/introduction-to-html/getting-started/index.html`
- **Source anchors:** The main rendered content region (`body > p`)
- **Linked Stylesheets:** None
- **Linked Scripts:** None

## Baseline Observation (Before Edits)

- `index.html` is MDN's minimal introductory HTML starter page.
- It includes the standard responsive viewport meta tag: `<meta name="viewport" content="width=device-width">`.
- The document body contains a single paragraph representing the main rendered content region: `<p>This is my page</p>`.
- At both target viewports (360×800 and 1280×800):
  - Document element and body do not experience horizontal overflow (`scrollWidth <= clientWidth` and `scrollWidth <= viewportWidth`).
  - No scrollbars are rendered.
  - The paragraph element renders within viewport bounds (`left: 8px`, `right: 352px` at 360px width; `left: 8px`, `right: 1272px` at 1280px width).
  - No controls are clipped or hidden (`display: block`, `visibility: visible`, `overflow: visible`).
  - DOM structure and content order are strictly identical across both widths.
- No JavaScript runs on the page; zero console errors and zero `pageerror` events occur.

## Change Made

- In accordance with the coursework instructions: *"If the target behavior is already correct, contribute the regression test and precise documentation rather than manufacturing a defect."*
- Kept `html/introduction-to-html/getting-started/index.html` intact to preserve its teaching purpose as a starter template.
- Added `html/introduction-to-html/getting-started/README.md` documenting local serving and the automated Playwright check.
- Added `tests/course/r18-t032.mjs` verifying responsive layout integrity at 360×800 and 1280×800, checking DOM metrics, bounding boxes, scroll container labeling, and verifying failure detection under deliberate layout overflow and `COURSE_FORCE_FAILURE`.
- Recorded test evidence and screenshots under `work/R18-T032/`.
