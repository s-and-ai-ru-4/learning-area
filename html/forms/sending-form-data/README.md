# Sending form data: GET walkthrough

From the repository root, start the static server:

```sh
node tests/course/server.mjs
```

Open <http://127.0.0.1:8000/html/forms/sending-form-data/get-method.html>.
The greeting input (`#say`) starts as `Hi`; the recipient
(`input[name="to"]`) starts as `Mom`. At a 1280×800 viewport, the form is
420px wide, labels are 240px wide, and inputs float to the right.

1. Set the greeting to `Hello & welcome`.
2. Set the recipient to `Khushal Dangar`.
3. Click **Send my greetings**.
4. Expect a GET navigation to
   `http://example.com/?say=Hello+%26+welcome&to=Khushal+Dangar`.
   Spaces become `+` and the literal ampersand becomes `%26`. Decoding the
   query recovers the two original field values. There is no request body.

This is a static demonstration of form serialization, not an application server.
`example.com` is a placeholder action, so a manual run's destination page does
not promise to echo values. Use the automated check below for an offline,
repeatable walkthrough with a local response fixture.

## Executable walkthrough

```sh
npm ci --prefix tests/course
npx --prefix tests/course playwright install chromium
node tests/course/r18-t037.mjs
```

The command starts/stops its own server and browser, checks the defaults and
computed layout, fills those exact selectors, and captures the real GET request.
It intercepts `http://example.com/` and returns a local plain-text response:

```text
say: Hello & welcome
to: Khushal Dangar
```

No request reaches the public placeholder site. The full URL, HTTP method,
empty body, decoded query values, and fixture response are asserted.
`work/R18-T037/form-filled.png` records the filled form before submission;
`work/R18-T037/results.json` records actual results and tool versions.
Unexpected browser exceptions and assertion failures make the command fail.
