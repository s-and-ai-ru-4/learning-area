# R18-T053 Baseline vs. Changed & Expected vs. Actual Results

- **Target page**: `javascript/apis/video-audio/start/index.html`
- **Anchors**: `video`, `button`, `a`
- **Test script**: `tests/course/r18-t053.mjs` (`PASS: R18-T053 media fallback and recovery checks passed`)

## Baseline vs. Changed Results

| Condition | Baseline | Changed |
| --- | --- | --- |
| Missing media (`404` on `/video/*`) | `video.networkState === 3`, `video.readyState === 0`, empty `<video>` box (`302×152`), `fallbackText: []`, no error message, no retry button | `.media-fallback` visible (`role="alert"`, `"Unable to load video. Please check the media source and try again."`), `button.retry-media` enabled, `a.media-fallback-link` & `<video>` inline fallback `<p><a href="video/sintel-short.mp4">` present |
| Empty media payload (`200` with 0-byte body) | Blank `<video>`, no error display, no retry/recovery | `.media-fallback` visible with retry button and fallback link |
| Recovery after restoring local `/video/*` | No recovery control in DOM | Clicking `button.retry-media` busts Blink's in-memory media buffer (`?retry=N`), reloads local video (`status: 206`), hides `.media-fallback`, restores `720×306` player (`readyState: 4`) |
| Healthy media load | `720×306`, `readyState: 4`, `0` `pageerror`s | `720×306`, `readyState: 4`, `.media-fallback` hidden (`display: none`), `0` `pageerror`s |
| Teaching starter structure | `<video controls>`, `.controls` buttons, credit `<a>`, `<script src="custom-player.js">` | All preserved intact |

## Expected vs. Actual Results (from `node tests/course/r18-t053.mjs`)

| Scenario | Expected | Actual | Status |
| --- | --- | --- | --- |
| Missing media (`404`) fallback | `networkState === 3`, `readyState === 0`, `.media-fallback` visible with `role="alert"`, `button.retry-media` enabled, no overlap with credit `<p>`, `0` `pageerror`s | `networkState: 3`, `readyState: 0`, `fallbackHidden: false`, `fallbackRole: "alert"`, `retryDisabled: false`, `player.bottom (168) <= credit.top (326)`, `pageErrors: []` | PASS |
| Retry while media still fails | Fallback stays visible and retry button re-enables | `fallbackHidden: false`, `retryDisabled: false` | PASS |
| Recovery from missing media (`404` -> local fixture) | Clicking `button.retry-media` fetches `/video/sintel-short.mp4` (`206`), hides `.media-fallback`, `readyState >= 2`, `720×306`, `0` `pageerror`s | `status: 206`, `fallbackHidden: true`, `readyState: 4`, `videoWidth: 720`, `videoHeight: 306`, `pageErrors: []` | PASS |
| Empty media payload (`200`, 0 bytes) & recovery | `.media-fallback` appears on empty payload; after `unroute` + `button.retry-media`, video recovers to `720×306` (`readyState >= 2`), `0` `pageerror`s | `emptyFallback: { readyState: 0, networkState: 3, fallbackHidden: false }`, `emptyRecovered: { readyState: 4, videoWidth: 720, videoHeight: 306, fallbackHidden: true }`, `pageErrors: []` | PASS |
| Normal healthy load | Video loads (`720×306`, `readyState >= 2`), `.media-fallback` remains hidden (`display: none`), `0` `pageerror`s | `videoWidth: 720`, `videoHeight: 306`, `readyState: 4`, `fallbackHidden: true`, `fallbackDisplay: "none"`, `pageErrors: []` | PASS |
