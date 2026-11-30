# R18-T043 baseline

URL: http://127.0.0.1:<port>/javascript/building-blocks/functions/conflict.html

## Files inspected
- `javascript/building-blocks/functions/conflict.html`: renders `<p>My body</p>`, loads `first.js`, loads `second.js`, and calls `greeting()`.
- `javascript/building-blocks/functions/first.js`: declares `const name = 'Chris'` and `greeting()` (`alert('Hello Chris: welcome to our company.')`).
- `javascript/building-blocks/functions/second.js`: declares `const name = 'Zaptec'` and `greeting()` (`alert('Our company is called Zaptec.')`).

## Observed baseline behavior
- Main rendered content: single `<p>` with text `My body`.
- Script conflict (intended MDN teaching behavior): loading `second.js` after `first.js` throws `SyntaxError: Identifier 'name' has already been declared` because `const name` is declared in global scope in both files; `second.js` aborts and `first.js`'s `greeting()` remains active.
- Initial `greeting()` call triggers 1 native `alert()` dialog: `Hello Chris: welcome to our company.`.
- Repeated interaction: calling `greeting()` again triggers 1 `alert()` per call without duplicating `<p>` or other DOM nodes, and leaves no active timers or event listeners.
- Static page decision: source files are kept unchanged to preserve the MDN teaching purpose; repeated interaction/toggle idempotency and cleanup are verified in `tests/course/r18-t043.mjs`.
