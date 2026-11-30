# Baseline — R18-T049 (`javascript/oojs/introduction/oojs.html`)

- **Date:** 2026-12-01
- **Page:** `javascript/oojs/introduction/oojs.html`
- **Linked Stylesheets / Scripts:** None (inline empty `<script>` element for console-based OOJS exercises)
- **Source Anchor:** `a` (`<a href="https://developer.mozilla.org/en-US/docs/Learn/Common_questions/What_are_browser_developer_tools">What are browser developer tools</a>`)

## Baseline Observation (Before Edits)

- The page renders a single `<p>` instructing learners to enter commands in their browser's JavaScript console.
- The `<p>` contains an `<a>` element pointing to the MDN "What are browser developer tools" documentation (`https://developer.mozilla.org/en-US/docs/Learn/Common_questions/What_are_browser_developer_tools`).
- The anchor has a non-zero bounding box, is visible, and loads with zero `pageerror` events.
- Because the target behavior is already correct, `oojs.html` is retained unchanged to preserve its teaching purpose.

## Changes Made

- Preserved `javascript/oojs/introduction/oojs.html` unchanged.
- Added `javascript/oojs/introduction/README.md` with local run and Playwright regression instructions.
- Added `tests/course/r18-t049.mjs` verifying the valid baseline, a temporary in-page mutation (removing `href` from `<a>`), and an unmutated fresh context check.
