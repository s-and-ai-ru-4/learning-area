# Video and audio examples

From the repository root, run `node tests/course/server.mjs`, then open
<http://127.0.0.1:8000/html/multimedia-and-embedding/video-and-audio-content/simple-video.html>.
The example uses the local `rabbit320.webm` file and native video controls.
If JavaScript detects no video capability or no WebM codec support, it moves the
existing fallback paragraph into the page, exposing a direct download link.
Browsers that do not recognize `<video>` also retain the original HTML fallback.

## Regression check

```sh
npm ci --prefix tests/course
npx --prefix tests/course playwright install chromium
node tests/course/r18-t036.mjs
```

The command manages its own server and Chromium. In a fresh supported context it
loads the local media, checks native metadata and controls, and plays muted video
until playback time advances. In two more fresh contexts it stubs `canPlayType`
as absent or as returning an empty string, and blocks media decoding with a local
415 response. Both paths must display the fallback and remove unusable controls.
The download must resolve to the existing local WebM file with status 200.
These are capability simulations, not claims to emulate an old browser engine.
No replacement native API, public service, permission, or hardware is required.
Unexpected page errors and failed assertions return a nonzero exit status.
