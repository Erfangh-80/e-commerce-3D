# Visual + end-to-end harness

This exists because the 3D model was reported as "not loading" twice and both
times I answered by *reading code* instead of *looking at the page*. The first
real screenshot showed the cause in seconds: the canvas was rendered 578 px below
its own frame, outside the visible area.

A screenshot beats a theory.

## Setup (once)

```bash
npm i -D puppeteer-core @sparticuz/chromium
node tools/shots/setup-libs.mjs     # unpacks Chromium's shared libs
```

`setup-libs.mjs` is needed because this container has no `apt` network access.
`@sparticuz/chromium` ships the libraries, so we unpack them into `.chromelibs/`
(ignored by git) and point `LD_LIBRARY_PATH` at them.

## Commands

| Command | What it does |
|---|---|
| `npm run shot -- /path` | screenshot of any route + layout audit |
| `npm run shot -- / --full` | full-page screenshot |
| `npm run shot -- /product/runner-a1 --w=390 --h=844` | mobile viewport |
| `npm run test:e2e` | drives add-to-cart → cart → checkout for real |

Both need the app running:

```bash
npm run dev                                   # then BASE=http://localhost:4321 npm run test:e2e
npm run build && PORT=4399 node dist/server/entry.mjs   # production
```

## What the audits catch

- a `<canvas>` that escapes its `.stage-grid` frame (the original 3D bug)
- horizontal overflow (a single overflowing child makes the whole page scroll)
- the boot cover failing to remove itself

## Rule

Do not report a UI feature as working from markup alone. Run it.

## Guard rails added after the "model does not load" bug

| script | what it proves | run it when |
|---|---|---|
| `npm run test:e2e` | canvas exists **and fills its frame** (0 px overflow), add-to-cart → badge → cart → checkout, zero page errors | after touching the PDP, the cart or checkout |
| `npm run test:hover` | the card's second angle is deferred, then attaches and decodes on `pointerenter` | after touching `ProductCard` |
| `npm run test:perf` | per-route KB + request count + DCL/load | after any asset or bundling change |
| `node tools/shots/boot.mjs / 1440` | the loading cover itself, captured at 70 KB/s | after touching `BootGate` |
| `node tools/shots/audit.mjs --w=390 /route...` | nothing widens the document past the viewport | before shipping a layout change |

Headless Chromium reports `(hover: none)` and `(pointer: coarse)`. `hover.mjs`
starts the browser with `--blink-settings=primaryHoverType=2,…`; without that
flag the page is right to skip the hover wiring and the test would pass while
proving nothing.
