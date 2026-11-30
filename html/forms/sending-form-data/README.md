# Sending Form Data (`get-method.html`)

This example demonstrates a basic HTML form using `method="get"` with `#say`, `input[name="to"]`, and a submit `<button>`.

## Motion & Focus Notes

- `get-method.html` is a static, non-animated page (`animationName: none`, `transitionDuration: 0s`).
- Emulating `prefers-reduced-motion: reduce` leaves all form controls visible, usable, and properly laid out.
- Keyboard navigation (`Tab`) moves focus sequentially through `#say`, `input[name="to"]`, and `<button>` with a visible browser focus indicator at both desktop (`1280px`) and mobile (`375px`) widths.

## Run & Test

Start a local HTTP server from the repository root:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/html/forms/sending-form-data/get-method.html`.

Run the automated Playwright regression test:

```bash
node tests/course/r18-t059.mjs
```
