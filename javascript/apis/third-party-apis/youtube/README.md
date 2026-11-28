# YouTube search example

From the repository root, run `node tests/course/server.mjs`, then open
<http://127.0.0.1:8000/javascript/apis/third-party-apis/youtube/index.html>.
Live searches require a YouTube Data API key in `script.js` and access to the
Google and YouTube APIs.

## Regression check

```sh
npm ci --prefix tests/course
npx --prefix tests/course playwright install chromium
node tests/course/r18-t034.mjs
```

The check starts and stops its own local server and Chromium. Local fixtures
replace both Google scripts: no API key, remote video, or public API is needed.
It initializes the client twice, searches for `cats` and then `dogs`, and checks
that each submission makes one request and renders exactly two 480px players.
Replacing results must destroy the previous players, including their simulated
timers and message listeners. Clearing results must release all four players.
The fixtures model resource ownership, not YouTube's private implementation.
Unexpected browser exceptions and assertion failures fail the command.
