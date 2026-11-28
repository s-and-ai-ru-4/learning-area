# Web font examples

From the repository root, run `node tests/course/server.mjs`, then open
<http://127.0.0.1:8000/css/web-fonts/google-font.html>.
The live page uses Google Fonts for Lobster headings and Raleway paragraphs.

## Offline regression check

```sh
npm ci --prefix tests/course
npx --prefix tests/course playwright install chromium
node tests/course/r18-t035.mjs
```

The check starts and stops its own server and Chromium. It intercepts the Google
Fonts stylesheet and supplies two fonts already committed in `fonts/`:
Zantroke under the test family name `Lobster`, and Cicle Fina under `Raleway`.
These are deterministic test substitutes, not visual equivalents of the live
Google fonts. Production HTML and CSS retain their original teaching behavior.
The fixture loads both local WOFF files, waits for `document.fonts.ready`, and
rejects any unmocked external request or unexpected browser exception.

In each of two fresh 1280×800 contexts, expect one h1, two h2s, five paragraphs,
an 800px centered body, a 40px h1, and 14px paragraphs with 22.4px line height.
All text, loaded font state, and element rectangles must match across contexts.
This page has no images, clock, randomness, permissions, or hardware to stub.
