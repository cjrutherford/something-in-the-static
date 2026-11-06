# Phase 4 — Device, Accessibility & Installability Matrix

Dependency-free harness: `scripts/device-matrix.mjs` (Node 20+, no npm installs).
It builds with Vite, serves `dist/` over an ephemeral `127.0.0.1` HTTP port, launches
headless Chrome with the DevTools Protocol, and drives the real UI through a hand-written
CDP client (built-in `WebSocket` + `fetch`).

## Exact command

```bash
node scripts/device-matrix.mjs
# or, if Chrome is not at /usr/bin/google-chrome:
CHROME_BIN=/path/to/chrome node scripts/device-matrix.mjs
```

stdout is a JSON summary; progress goes to stderr. Exit code is non-zero when any
viewport check fails, `Page.getInstallabilityErrors` is unavailable/empty-result
expectation fails, the manifest is missing required fields, or an unfiltered
runtime/console error is captured.

Latest run: **exit 0**, **16.7 s** wall clock (well under the 90 s target), Chrome
`/usr/bin/google-chrome` 156.0.8078.47, Node `v22.22.1`.

## Matrix and results

All checks passed (`9/9` viewports, `89/89` checks).

| Viewport | Mobile emulation | Overflow `scrollWidth / innerWidth` | Dock | CARE drawer `bottom ≤ dock top` | Drawer body scroll | Smallest touch target | Forced colors | Reduced motion |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 320×568 | yes | 320 / 320 | 6/6 inside | 348.1 ≤ 414.2 | 704 > 99, `overflow-y:auto` | 51.0×28.0 | solid borders, no overflow | 1e-06 s |
| 360×740 | yes | 360 / 360 | 6/6 inside | 520.1 ≤ 586.2 | 671 > 271, `overflow-y:auto` | 51.0×28.0 | solid borders, no overflow | 1e-06 s |
| 375×667 | yes | 375 / 375 | 6/6 inside | 447.1 ≤ 513.2 | 654 > 198, `overflow-y:auto` | 51.0×28.0 | solid borders, no overflow | 1e-06 s |
| 390×844 | yes | 390 / 390 | 6/6 inside | 624.1 ≤ 690.2 | 638 > 375, `overflow-y:auto` | 51.0×28.0 | solid borders, no overflow | 1e-06 s |
| 412×915 | yes | 412 / 412 | 6/6 inside | 695.0 ≤ 759.2 | 621 > 446, `overflow-y:auto` | 51.0×28.0 | solid borders, no overflow | 1e-06 s |
| 768×1024 | yes | 768 / 768 | 6/6 inside | 425.3 ≤ 898.0 | 278 > 278 (fits) | 58.8×28.0 | solid borders, no overflow | 1e-06 s |
| 667×375 landscape | yes | 667 / 667 | 6/6 inside | 187.1 ≤ 272.0 | 407 > 62, `overflow-y:auto` | 58.8×28.0 | solid borders, no overflow | 1e-06 s |
| 1024×768 | yes | 1024 / 1024 | 6/6 inside | 425.3 ≤ 642.0 | 278 > 278 (fits) | 58.8×28.0 | solid borders, no overflow | 1e-06 s |
| 1440×900 | no | 1440 / 1440 | 6/6 inside | 425.3 ≤ 773.0 | 278 > 278 (fits) | 58.8×28.0 | solid borders, no overflow | 1e-06 s |

Drawer left/right edges stayed inside every viewport. The narrowest left/right pair was
`6.4 / 313.6` at 320×568 and the widest `300.1 / 1139.9` at 1440×900.

### Touch targets (measured, CSS px, minimum 24×24)

Every visible instance of `.action-pill-btn`, `.sfx-toggle-btn`, `.pet-slot-tab`, and
`.trajectory-pill` was measured (10 elements per viewport). `.konfab-mini-btn` was measured
after entering Konfabulator mode once per viewport (5 buttons, `30×30`).

- `.action-pill-btn`: 32–36 px tall on desktop/mobile (36 px under 600 px wide).
- `.sfx-toggle-btn`: 32–36 px tall.
- `.pet-slot-tab`: 30 px tall.
- `.trajectory-pill`: 28 px tall (smallest dimension in the matrix).
- `.konfab-mini-btn`: 30×30 px.

All pass the 24×24 floor. The 28 px trajectory pill is the tightest target and sits below
the 44 px "comfortable" guidance, but it is not a WCAG 2.2 AA (24 px) failure.

### Semantics

- `#prongPort` → `<button>`; `#statusHint` → `<button>`; `#copyCodeBox` → `div role="button"`
  with `tabindex="0"` and Enter/Space handling.
- `#hudPanelDrawer` → `role="dialog"`, no `aria-live` attribute.
- `#lcdCanvas` → `role="img"`, `aria-label="Aetheria habitat canvas"`.
- PRONG `LINK` control → `<button>`.

## JSON summary (trimmed to the evidence)

```json
{
  "ok": true,
  "summary": { "viewports": 9, "viewportsPassed": 9, "checks": 89, "checksPassed": 89 },
  "installability": {
    "api": "Page.getInstallabilityErrors",
    "apiError": null,
    "errors": [],
    "manifestErrors": []
  },
  "manifest": { "status": 200, "contentType": "application/json; charset=utf-8" },
  "diagnostics": { "exceptions": [], "consoleErrors": [], "ignored": [] }
}
```

Every viewport entry in the JSON contains its `checks[]` array (name, ok, detail/error),
so failures are attributable to a specific assertion and measurement rather than a single
opaque boolean.

### PWA installability

`Page.getInstallabilityErrors` is available in this Chrome build and returned
`installabilityErrors: []`; `Page.getAppManifest` also returned an empty `errors` array.
The manifest fetch (`/manifest.json`, 200, `application/json`) has `id`, `name`,
`short_name`, `start_url`, `scope`, `display: "standalone"`, `theme_color`,
`background_color`, and 192×192 + 512×512 (+ maskable 512) icons. The harness asserts
those required fields and the display mode.

Caveat: this is Chrome's installability criteria on a localhost secure context. It does
not exercise the real install banner / `beforeinstallprompt` UX, OS-level install flow, or
an HTTPS deployment.

## Soft-keyboard simulation (390×844 and 375×667)

The harness opens PRONG, focuses `#remoteCodeInput`, then shrinks the emulated viewport by
300 px with `Emulation.setDeviceMetricsOverride`:

| Viewport | Emulated inner/visual height | Input rect | LINK rect | Backdrop | Result |
| --- | --- | --- | --- | --- | --- |
| 390×844 → 390×544 | 544 | top 324.2, bottom 360.2 | top 324.2, bottom 360.2 | 544 / 544, `overflow-y:auto` | input + LINK fully inside visual viewport |
| 375×667 → 375×367 | 367 | top 260.3, bottom 296.3 | top 260.3, bottom 296.3 | 412 / 367, `overflow-y:auto` | input + LINK fully inside visual viewport; backdrop also scrollable |

Focus stays on `#remoteCodeInput` after the viewport shrink in both cases.

**This is emulation, not a real iOS/Android keyboard.** It only changes the viewport size.
Real keyboards differ in ways this cannot cover:

- iOS Safari shrinks the *visual* viewport while the layout viewport keeps its height,
  adjusts `visualViewport.offsetTop`, and relies on the page/backdrop scrolling; Chrome
  emulation ties `innerHeight` and the visual viewport together.
- Android Chrome may resize the layout viewport (`interactive-widget=resizes-content`)
  or only the visual viewport, depending on the browser version and keyboard.
- No IME, autocorrect, predictive text bar, safe-area inset animation, or keyboard
  show/hide timing is exercised. `enterkeyhint="go"` only exists as markup here.
- The harness inputs a value programmatically; it does not type through the IME.

A manual pass on a physical iOS Safari and Android Chrome device is still required before
calling soft-keyboard support shipped.

## Forced-colors emulation

`Emulation.setEmulatedMedia` with `[{name:'forced-colors', value:'active'}]` was applied
per viewport. `matchMedia('(forced-colors: active)').matches` was `true` in all nine
viewports, and `#hudPanelDrawer`, `#dockBtnCare`, and `#btn-a` all kept a non-`none`
border with a non-zero width. No horizontal overflow was introduced.

**Limitations:** this verifies the app's `@media (forced-colors: active)` rules and that
glass panels do not lose their outlines. It does not reproduce a specific OS palette
(Windows High Contrast Black/White, etc.), real system color values, native control
rendering, or legibility of every text/icon against `Canvas`/`ButtonText`. Manual
high-contrast verification on Windows and a forced-colors browser pass remain worthwhile.

## Reduced motion

`prefers-reduced-motion: reduce` was emulated per viewport. `matchMedia` matched, every
`.dock-btn` computed `transition-duration` was `1e-06s` (≤ 0.01 s), and no page errors
were emitted during the phase. The app's global reduced-motion rule zeroes animation and
transition durations, so this is a real pass rather than a parse artifact.

## Defects and observations

**No blocking app defects were found.** No app source was modified. Non-blocking
observations from the run:

1. **PRONG initial focus** lands on `#copyCodeBox` (the first tabbable element) rather
   than `#remoteCodeInput`, because `activateModal()` calls `focusFirst()` on the next
   animation frame. The harness waits for that frame and then focuses the input, and the
   focus survives the emulated keyboard shrink. This is a keyboard/UX nit, not a WCAG
   failure.
2. **Very short screens are cramped but functional.** At 320×568 the CARE drawer is
   ~178 px tall with a ~704 px scroll body; at 667×375 landscape it is ~129 px tall with
   a ~407 px scroll body. The drawer stays above the dock and scrolls internally, so it
   passes, but the usable list area is small on those devices.
3. **`#hudPanelDrawer` uses `aria-modal="false"`.** That matches its non-modal drawer
   behaviour (the dock remains interactive), so it is intentional; it is called out here
   because the element is `role="dialog"` and a future change to modal behaviour would
   need `aria-modal="true"` plus a focus trap.
4. **28 px `.trajectory-pill`** is the tightest touch target. It clears the 24 px AA
   floor but is below the 44 px comfort target; only a concern if the product wants
   Apple/Material comfort sizing.

## Remaining manual-device risks

- Real iOS Safari and Android Chrome soft keyboards (visual vs layout viewport, IME,
  safe-area insets, `enterkeyhint`, keyboard timing) — see the emulation caveat above.
- Real OS forced-colors/high-contrast palettes and native control rendering.
- Actual PWA install flow (HTTPS deployment, install banner, standalone launch, OS
  app-switcher behaviour) and `display_override` handling.
- Device pixel ratio > 1 and real GPU/canvas rendering, plus touch-event timing
  (`touchstart` handlers in the dock) that CDP mouse emulation does not reproduce.
- Landscape notch/safe-area insets on notched phones; the matrix uses a plain
  667×375 viewport.
- Screen-reader announcement order (VoiceOver/TalkBack), which the AX-tree and
  semantics checks approximate but do not replace.
