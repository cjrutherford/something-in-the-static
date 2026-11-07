# Phase 4 — Deterministic Canvas Visual Regression

Status: **green** on the reference host (Chrome 156 / Linux x64).  
Harness: `scripts/canvas-visual.mjs` (new; dependency-free, Node 20+).  
Baselines: `tests/canvas-baseline/*.png` + `tests/canvas-baselines.json` (new).

## 1. Coverage

The harness captures the real `#lcdCanvas` bitmap with
`canvas.toDataURL('image/png')`. It does **not** capture the DOM HUD or a
compositor screenshot, so a canvas regression cannot hide behind an unchanged
HUD (and vice versa — `scripts/visual.mjs` remains the HUD/DOM gate).

| Scene | Viewport | State | Frozen tick | PNG bytes | Fingerprint mean luma |
| --- | --- | --- | ---: | ---: | ---: |
| `desktop-room` | 1440×900 | Fixed Baby I (Puffil) room | 24 | 506,864 | 19.67 |
| `desktop-expedition` | 1440×900 | Floor-1 rogue-lite dungeon spawn room (`SUNLIT PLAINS · FLOOR 1/5` Warden Dungeon HUD) | 28 | 91,330 | 37.81 |
| `mobile-room` | 390×844 | Fixed Baby I room after a fresh mobile boot | 24 | 153,101 | 20.80 |

Baseline PNGs total **751,295 bytes (~734 KiB)**; the manifest is **6,260
bytes**. The expedition scene is reached through the real UI
(`EXPLORE → DUNGEON EXPEDITION → B/SPACE`) and is verified by a test-only
`fillText` probe that must observe a dungeon floor header
(`[FLOOR n/m]`), not just the gateway copy.

All three views are 1× DPR and match the canvas bitmap exactly:

- desktop: 1440×900 CSS px / 1440×900 bitmap
- mobile: 390×844 CSS px / 390×844 bitmap

## 2. Freeze method

### 2.1 Virtual-time boot

`Page.navigate` and `Emulation.setVirtualTimePolicy` are dispatched in the
same turn (navigation first):

```json
{
  "policy": "pauseIfNetworkFetchesPending",
  "budget": 3000,
  "maxVirtualTimeTaskStarvationCount": 10000
}
```

`pauseIfNetworkFetchesPending` pauses the virtual clock while document/script
fetches are pending, then advances the fixed 3000 ms budget. The
`Emulation.virtualTimeBudgetExpired` event is used as the deterministic boot
barrier. A bounded fallback grants extra 1000 ms virtual-time budgets if a very
slow host has not set `#app[data-booted="true"]` yet; it never relies on real
wall-clock sleeps for rendering.

### 2.2 Absolute animation tick

The app's visual animation is driven by `setInterval(..., 400)` in
`src/main.js`, which toggles the two-frame sprite animation and advances
`renderer.animationTick`. A test shim injected **before app modules**:

- wraps that 400 ms interval,
- counts its invocations in `window.__cv.tick`,
- records its virtual start time in `window.__cv.start`.

Each capture advances virtual time to:

```text
start + (targetTick + 0.5) * 400 ms
```

Targets are **24** (`desktop-room`), **28** (`desktop-expedition`) and **24**
(`mobile-room`). Pausing half a tick after the target means the target callback
has definitely run and no interval callback is racing the pause boundary.
Because the target is an **absolute tick index**, a few milliseconds of boot
jitter cannot shift the captured frame by one tick. The harness then re-reads
the tick, requires it to equal the target exactly, and requires the capture
tick to equal the advance target. All targets stay below the app's 15 s
simulation heartbeat.

### 2.3 RAF flush barrier (important obstacle)

CDP `Emulation.virtualTimeBudgetExpired` can be delivered **before the
renderer's final BeginFrame**. During development this produced a real,
intermittent false result: the `desktop-expedition` capture was byte-identical
to the room baseline because the canvas still held the previous frame even
though the tick counter had advanced to 28. The same race made the room and
mobile frames differ by ~0.2–4% between otherwise identical runs.

The harness fixes this with a synchronous RAF barrier injected by the same
pre-app shim:

1. record pending `requestAnimationFrame` callbacks,
2. advance virtual time to the absolute tick,
3. cancel the native copy of each pending callback and invoke it manually,
4. repeat until two consecutive flushes produce the same `toDataURL` hash,
5. read the canvas and require its SHA-256 to match the stabilized hash.

This is test instrumentation in the injected page seed, not an app-source hook.
It does not alter drawing; it only guarantees that the frozen frame has been
painted before it is read. Canonical runs use two flushes per scene.

`virtualTimeMs` in the manifest is diagnostic only. It is measured from the
browser page origin; the mobile boot's ticker start can shift by ~100 ms
between runs even though the absolute tick and pixels are identical. The
comparison never uses timestamps as a gate.

The app's 15 s simulation heartbeat is relative to each document's own boot:
desktop captures occur ~9.8 s and ~11.4 s after boot, and mobile ~9.8 s after
its fresh boot. The larger absolute mobile `virtualTimeMs` value includes the
prior desktop document's virtual time and is still comfortably below the mobile
heartbeat at boot + 15 s.

### 2.4 Other determinism controls

- **Date**: `Date` is frozen at `2026-06-15T12:00:00Z`; timers still follow
  virtual time.
- **PRNG**: `Math.random` is replaced with a fixed-seed xorshift-style PRNG so
  dungeon generation, particles and P2P codes are stable.
- **Reduced motion**: `prefers-reduced-motion: reduce` is emulated and an
  injected stylesheet disables CSS animations/transitions.
- **Fixture**: a fixed Baby I / Puffil (`Nova`) sanctuary record is written to
  `AETHERIA_SANCTUARY_PETS` before boot; tutorial is marked seen; save keys are
  cleared on every navigation.
- **Battery telemetry**: `navigator.getBattery()` is pinned to level `1.0`,
  `charging: false`, so the host-dependent symbiosis buff never activates.
- **PeerJS**: the broker socket is deterministically rejected by a WebSocket
  proxy, and `Network.setBlockedURLs` blocks `*peerjs*`.
- **Chrome flags**: `--disable-gpu`, `--force-device-scale-factor=1`,
  `--force-color-profile=srgb`, `--disable-lcd-text`, `TZ=UTC`.

## 3. Comparison and tolerance

PNGs are decoded in a separate blank Chrome target via data URLs and 2D
canvas, matching the approach of `scripts/visual.mjs`. The comparator reports:

- changed pixel count / percentage (a pixel changes when its largest RGB
  channel delta exceeds `pixelDelta`),
- mean per-pixel RGB delta over the whole canvas,
- maximum channel delta,
- 16×16 grayscale luma fingerprint drift.

Defined thresholds:

| Check | Limit | Rationale |
| --- | ---: | --- |
| per-pixel change threshold | RGB max delta > **8** | ignores 1–8/255 antialiasing and sub-pixel raster noise |
| changed pixels | ≤ **0.5 %** | bounds a small localized GPU/driver/font difference; a real art change is far larger |
| mean delta | ≤ **3 / 255** | bounds widespread low-amplitude rasterization drift |
| fingerprint mean luma | ≤ **2** levels | catches structural change across the whole frame while tolerating tiny global shifts |
| animation tick | **exact match** | hard determinism gate |
| canvas dimensions | **exact match** | hard gate |
| baseline PNG SHA-256 | **exact match** | detects edited/corrupted baseline files |

On the reference host the gate is much stricter than the tolerance: all three
scenes compare **byte-identical** (`changedPct = 0`, `meanDelta = 0`,
fingerprint delta `0`, `identical: true`). The tolerance is headroom for a
different GPU/driver/Chrome/font stack, not something this host relies on.

## 4. Commands

```bash
# Write/refresh PNG baselines and the manifest
node scripts/canvas-visual.mjs --update

# Compare current canvas against the baselines (exit 1 on failure)
node scripts/canvas-visual.mjs

# Help
node scripts/canvas-visual.mjs --help

# Optional failure diagnostics (writes <scene>.current.png outside the repo)
CANVAS_VISUAL_DEBUG_DIR=/tmp/canvas-debug node scripts/canvas-visual.mjs
```

The harness builds with Vite, serves `dist/`, launches headless Chrome with a
temporary profile, prints a JSON summary to stdout, and cleans up Chrome, the
HTTP server and the profile. Progress goes to stderr.

## 5. Evidence

Reference environment:

```text
Node        v22.22.1
Chrome      Chrome/156.0.8078.47
Revision    @1d17a2e2ee147bb7d6ae2ab6abdb3a2510c17775
Platform    linux-x64
DPR         1
TZ          UTC
Rasterizer  software (--disable-gpu), sRGB
```

Baseline hashes:

```text
desktop-room       50bbc69cc9e2d15bca85441143a6264bc561a1b5031fb50a3a10521cd1b110cd
desktop-expedition c453498056590625580811bb0de010ff135e63e9d325b3fd72ae5611ed99890c
mobile-room        94e3719de1965f67bb2de73ef6cb57877f451379e0409eff2066e120b612d3c7
```

Run evidence:

| Run | Command | Exit | Result |
| --- | --- | ---: | --- |
| update 1 | `node scripts/canvas-visual.mjs --update` | 0 | 3 PNGs + manifest written |
| update 2 | `node scripts/canvas-visual.mjs --update` | 0 | same 3 scene SHA-256s (idempotent) |
| compare 1 | `node scripts/canvas-visual.mjs` | 0 | all 3 identical, 0 changed pixels, 0 exceptions |
| compare 2 | `node scripts/canvas-visual.mjs` | 0 | all 3 identical, 0 changed pixels, 0 exceptions |
| compare 3 (after update 2) | `node scripts/canvas-visual.mjs` | 0 | all 3 identical, 0 changed pixels, 0 exceptions |

Compare durations were ~1.3–1.5 s including the Vite build. Cleanup reported
`chromeStopped: true`, `serverClosed: true`, `profileRemoved: true` on every
run.

**Negative control:** the `desktop-room` baseline was temporarily replaced by
the `desktop-expedition` PNG (manifest hash updated so the integrity check
would pass). The comparison exited **1** with:

```text
desktop-room: changedPct 100, meanDelta 35.5167
failures: pixels/changed-pct (limit 0.5), pixels/mean-delta (limit 3)
```

The original baseline was restored and a subsequent compare returned to zero.

## 6. Limitations and remaining risks

- **Environment-specific baselines.** The manifest records Chrome version,
  revision, platform, DPR, color profile and fixed clock. A different Chrome
  major, OS/font stack, GPU/driver or DPR is expected to produce rasterization
  differences; regenerate baselines on that environment instead of comparing
  across environments. Cross-OS comparisons are not supported.
- **Canvas only.** DOM/HUD visual regressions are intentionally out of scope
  here; `scripts/visual.mjs` gates those regions with the canvas masked.
- **Ticker coupling.** Absolute-tick determinism depends on the app keeping
  the 400 ms `setInterval` visual ticker. If that interval changes, update
  `TICK_MS` and the tick targets. The harness fails loudly if it cannot observe
  the ticker.
- **PRNG call-order coupling.** The expedition layout is deterministic only
  while the number/order of `Math.random()` calls before dungeon generation is
  stable. New ambient randomness earlier in boot will change the dungeon
  layout; that is a legitimate visual diff for review, not a tolerance issue.
- **Virtual time, not a full machine clock.** Audio, real network latency and
  real host time are out of scope. PeerJS is blocked and the battery is pinned.
- **Three scenes.** The battle scene, evolution tree and other DOM-covered
  states are not gated by this harness. Only the room and one expedition state
  are covered, per the phase requirement.
- **Simulation heartbeat.** Captures deliberately stay below the app's 15 s
  simulation heartbeat. Scenes needing more virtual time would need explicit
  heartbeat control or a reset strategy.
- **2D canvas assumption.** `toDataURL()` is reliable for the current 2D
  context. If the renderer moves to WebGL, `preserveDrawingBuffer` or a
  different capture path will be required.
- **Node runtime.** The harness needs the built-in global `WebSocket` (Node 22+,
  or Node 20 with `--experimental-websocket`), matching the existing
  `e2e.mjs`/`visual.mjs` bootstrap.
- **Tolerance blind spot.** A very small localized change below the 8/255
  per-pixel threshold could pass the pixel metrics, but the 16×16 fingerprint
  and exact tick/dimension guards reduce that risk; on this host all reference
  runs are byte-identical, so any non-identical result is worth inspecting.
