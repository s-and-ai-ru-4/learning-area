# Superheroes JSON example

This directory contains examples accompanying the MDN tutorial on working with JSON in JavaScript:

- `heroes.html`: The starter template containing semantic `<header>` and `<section>` containers for dynamic superhero cards.
- `heroes-finished.html` & `heroes-finished-json-parse.html`: Completed reference implementations fetching and displaying `superheroes.json`.
- `style.css`: Stylesheet defining grid/flex layouts, responsive constraints, focus indicators, and reduced-motion rules.

## Accessibility, Motion & Focus Features

- **Responsive layout:** Body constrained with `max-width: 800px` and responsive viewport meta tag to prevent horizontal overflow on mobile screens.
- **Motion preferences:** Includes `@media (prefers-reduced-motion: reduce)` declaration to immediately neutralize animations and transitions when reduced motion is preferred.
- **Keyboard navigation & focus indicator:** Accessible `.skip-link` allowing screen reader and keyboard users to bypass header blocks, styled with high-contrast `:focus-visible` outlines (`3px solid #ffbf47`) that remain visible across all viewport widths.

## Serve it locally

From the repository root:

```bash
python3 -m http.server 8000
```

Then open <http://127.0.0.1:8000/javascript/oojs/json/heroes.html>.

## Run the automated check

The test starts an ephemeral static server and drives Chromium with Playwright:

```bash
node tests/course/r18-t029.mjs
```

The test validates:
1. **Desktop viewport (1280×800) under `no-preference` & `reduce`:** Confirms static non-animated baseline (`animationName === 'none'`, `transitionDuration === '0s'`), confirms `prefers-reduced-motion: reduce` matches when enabled, asserts visible keyboard focus indicator on the skip link (`outlineWidth >= 2px`, non-transparent), and verifies zero overflow.
2. **Mobile viewport (360×800) under `reduce`:** Confirms layout fits within mobile bounds without horizontal overflow and maintains visible keyboard focus.
3. **Deliberate failure detection:** Asserts that removing the focus indicator or injecting overflow fails strict assertions.
4. **Non-zero exit:** Validates non-zero exit on failure via `COURSE_FORCE_FAILURE=1`.
