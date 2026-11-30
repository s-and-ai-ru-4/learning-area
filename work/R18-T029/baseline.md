# Baseline — R18-T029 (`javascript/oojs/json/heroes.html`)

- **Date:** 2026-11-30
- **Student:** Shubham Vishal Agrawal (2601010346)
- **Task:** R18-T029 (Respect motion and focus preferences: javascript/oojs/json)
- **Page:** `javascript/oojs/json/heroes.html`
- **Source anchors:** The main rendered content region (`header`, `section`)
- **Linked Stylesheets:** `style.css`, Google Fonts (`Faster One`)
- **Linked Scripts:** Inline script block (starter template)

## Baseline Observation (Before Edits)

- `heroes.html` is the starter template accompanying the MDN Working with JSON tutorial.
- The baseline page is completely static and non-animated (`animationName: none`, `transitionDuration: 0s`).
- `style.css` defined a fixed `width: 800px; margin: 0 auto;` on `body` without responsive scaling, which resulted in horizontal overflow on viewports narrower than 800px.
- The baseline page lacked explicit keyboard navigation support (such as a skip link) and lacked high-contrast `:focus-visible` styling and `@media (prefers-reduced-motion: reduce)` declarations.

## Change Made

- Enhanced `javascript/oojs/json/heroes.html`:
  - Added responsive `<meta name="viewport" content="width=device-width">`.
  - Added an accessible `.skip-link` (`Skip to main content`) targeting `<section id="main-content">`.
- Enhanced `javascript/oojs/json/style.css`:
  - Changed `body` width to `max-width: 800px` with padding to ensure full responsiveness across desktop and mobile screens.
  - Added `@media (prefers-reduced-motion: reduce)` declaration to immediately neutralize animations, transitions, and smooth scrolling for users preferring reduced motion.
  - Added high-contrast `:focus-visible` outline (`3px solid #ffbf47`, `outline-offset: 2px`) for keyboard focus indication.
- Added `javascript/oojs/json/README.md` documenting local run and test instructions.
- Added `tests/course/r18-t029.mjs` verifying static layout, reduced-motion preferences, visible keyboard focus indicators across desktop (1280×800) and mobile (360×800) viewports, deliberate mutation detection, and non-zero exit on failure.
