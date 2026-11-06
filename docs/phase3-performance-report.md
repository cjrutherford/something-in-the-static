# Phase 3 — Performance & Long-Save Soak Report

**Status: green on the final v3/current build (Run D).** The final browser soak had
0 runtime exceptions, 0 console errors, no NaN/Infinity vitals, no
evolution-branch growth, 0.470 MiB heap growth against a 12 MiB budget, and a
verified 15 s heartbeat. The Node soak is green as well.

The harness also **caught a real regression during this task**: an intermediate
build of the EXPLORE drawer threw `ReferenceError: expedition is not defined` (and,
after a partial fix, `deviceLink is not defined`) from `src/ui/hub_config.js`. That
is an app bug in files outside this task's allowed scope; it is reported below with
evidence. The concurrent owner of those files fixed it during the run window. This
task did not modify app source.

- Date: 2026-11-05
- Runtime: Node `v22.22.1`, Chrome `156.0.8078.47` (headless), Linux
- Code under test: v3/current working tree (see “Revision caveat” below; the tree
  changed during the test window)
- New files:
  - `tests/soak.test.js`
  - `scripts/soak.mjs`
  - `docs/phase3-performance-report.md`

## Exact commands

```bash
# 1) Deterministic Node soak (no browser, no installs)
node tests/soak.test.js
# equivalent:
node --test tests/soak.test.js

# 2) Browser soak: build + static server + headless Chrome + CDP
node scripts/soak.mjs

# Optional overrides
CHROME_BIN=/usr/bin/google-chrome node scripts/soak.mjs
SOAK_MS=30000 node scripts/soak.mjs
```

`scripts/soak.mjs` builds with `node node_modules/vite/bin/vite.js build`, serves
`dist/` on an ephemeral `127.0.0.1` port, and launches Chrome itself. It does not
use Playwright, Puppeteer, or any new dependency.

## Budgets and why they were chosen

| Gate | Budget | Justification |
| --- | ---: | --- |
| Browser JS heap growth | **< 12 MiB** | The v3/current baseline is only ~1.34 MiB of used JS heap. 12 MiB is roughly 9× the entire baseline, so it ignores normal V8 heap fragmentation, lazy canvas allocations, and embedder noise while still catching a real unbounded cache. A leaked forecast array, listener, or drawer subtree would add far more than 12 MiB across 8,008 forecast calls and 100+ drawer/widget cycles. Observed growth was 0.40–0.47 MiB, i.e. under 4% of the budget. |
| Evolution forecast branches | **1 ≤ count ≤ 7, stable across calls** | Stage 4 (`ignisrex`) legitimately has 6 branches (3 noble + 3 penalty); stage 1 has 4. A ceiling of 7 leaves one future branch of headroom while still failing if old branch recipes are appended on every forecast. The test also requires the count and target order to be exactly stable, not merely under 7. |
| Unexpected runtime exceptions | **0** | Any uncaught page exception is a failure. |
| Unexpected console errors | **0** | `navigator.vibrate` and offline PeerJS noise are classified and counted separately; everything else fails the run. |
| Non-finite / out-of-range vitals | **0** | Vitals must remain finite and within their storage ranges throughout the browser soak. |
| 15s heartbeat proof | **`pet.lastSimTimestamp` advances** | Prevents a “green” run where timers were throttled and the simulation never ticked. |
| Node soak runtime | **< 3 s** | Keeps the soak cheap enough for every test run; measured 0.13–0.37 s across reruns. |

The 12 MiB budget is intentionally loose for a 20–25 second run. It is a
**regression trap, not a precise memory profile**. See “Remaining risks”.

## What the Node soak exercises

`tests/soak.test.js` (5 tests, deterministic, no DOM/localStorage):

1. **30 simulated days of care** — 720 hourly iterations with a 22:00–06:00 sleep
   cycle, meals, cleaning, and healing, plus three 2-hour `simulateCatchUp()` jumps.
   Every hour asserts finite, in-range vitals and boolean state flags.
2. **30 simulated days of total neglect** — reaches death (hour 44 in the measured
   run, “Severe Trauma & Care Neglect”), keeps every field finite, then sends a
   30-day post-death `simulateCatchUp()` and `advanceSimulation()` to prove the dead
   path is a no-op rather than a re-entrant death loop.
3. **Evolution forecast stability** — 5,000 calls each for `puffil`, `droplette`, and
   the stage-4 species `ignisrex`. Requires identical branch counts, identical
   target order, no duplicate targets, and proves that mutating a returned forecast
   array does not poison the next call.
4. **Save round-trip stability** — 2,000 `serializePet()` → `sanitizePetRecord()`
   cycles with stable top-level keys, daily-quest keys, and byte size (< 4 KiB).
   Also checks sanitizer idempotence and hostile-input clamping (NaN, Infinity,
   negative weight, 999 poops, `<script>` names, absurd age).
5. **Runtime budget** — asserts the suite finishes in under 3 seconds.

Measured Node run:

```text
# tests 5
# pass 5
# fail 0
# duration_ms 364.18   (reruns: 128.35–364.18 ms)
```

Individual test durations measured at 7.8–63.1 ms. The 3-second gate is not close
to being stressed.

## What the browser soak exercises

`scripts/soak.mjs`:

1. Boots the real app and dismisses the in-game tutorial via `#btnTutorialSkip`.
2. Runs a 20–25 s interaction loop:
   - opens and closes all six drawers (`CARE`, `TRAIN`, `EXPLORE`, `EVOLVE`,
     `STATUS`, `SYSTEM`) through the real dock and close buttons,
   - toggles Konfabulator widget mode and Bubble Orb mode on and off, including
     waiting for `#konfabWidgetRoot` and `#mobileBubbleRoot`,
   - lets the real 15 s simulation heartbeat run at least once.
3. Forces **8,008** `getEvolutionForecast()` calls through `Runtime.evaluate`:
   2,000 on the live pet, plus 2,000 each on real `Pet` instances for `puffil`,
   `droplette`, and `ignisrex`.
4. Measures before/after memory:
   - `Runtime.getHeapUsage` after forced GC (`HeapProfiler.collectGarbage` plus
     `--js-flags=--expose-gc`),
   - `Performance.enable` / `Performance.getMetrics`.
5. Filters only the documented noise (`navigator.vibrate`, PeerJS signalling), then
   fails on any remaining exception/console error, branch instability, non-finite
   vitals, missing heartbeat, or heap growth over 12 MiB.
6. Cleans up Chrome, the temporary profile, and the static server in `finally`.

## Measured results — v3/current

Four representative runs are reported. Runs A, B, and D passed. Run C is the
intermediate regression run that failed on errors while the memory/forecast gates
still passed. Additional reruns during the concurrent edits were all green after
the fix and varied by less than ~0.03 MiB of heap growth.

| Metric | Run A (25 s) | Run B (20 s) | Run C (regression, 25 s) | Run D (final, 25 s) |
| --- | ---: | ---: | ---: | ---: |
| Overall exit code | 0 | 0 | **1** | **0** |
| Total harness duration | 27,088 ms | 22,109 ms | 27,125 ms | 27,662 ms |
| Interaction soak duration | 25,287 ms | 20,281 ms | 25,328 ms | 25,336 ms |
| Interactions | 134 | 108 | 27 | 113 |
| Drawer open/close cycles | 102 | 82 | 17 | 85 |
| Widget mode toggles | 32 | 26 | 6 | 28 |
| Runtime exceptions | 0 | 0 | **5** | 0 |
| Console errors | 0 | 0 | 0 | 0 |
| Ignored noise (vibrate/PeerJS) | 0 | 0 | 0 | 0 |
| Heartbeat advanced | yes (+15.1 s) | yes (+15.0 s) | yes (+15.1 s) | yes (+15.1 s) |
| Forecast calls | 8,008 | 8,008 | 8,008 | 8,008 |
| `puffil` branches | 4 → 4 | 4 → 4 | 4 → 4 | 4 → 4 |
| `droplette` branches | 4 → 4 | 4 → 4 | 4 → 4 | 4 → 4 |
| `ignisrex` branches | 6 → 6 | 6 → 6 | 6 → 6 | 6 → 6 |
| Live `egg_solar` branches | 1 → 1 | 1 → 1 | 1 → 1 | 1 → 1 |
| Heap before (used) | 1,414,204 B / 1.349 MiB | 1,407,224 B / 1.342 MiB | 1,406,608 B / 1.341 MiB | 1,414,132 B / 1.349 MiB |
| Heap after (used) | 1,885,168 B / 1.798 MiB | 1,872,360 B / 1.786 MiB | 1,842,572 B / 1.757 MiB | 1,906,872 B / 1.819 MiB |
| **Heap growth** | **470,964 B / 0.449 MiB** | **465,136 B / 0.444 MiB** | **435,964 B / 0.416 MiB** | **492,740 B / 0.470 MiB** |
| Growth as % of 12 MiB budget | 3.74% | 3.70% | 3.47% | 3.92% |
| Nodes | 559 → 582 (+23) | 559 → 582 (+23) | 559 → 582 (+23) | 559 → 582 (+23) |
| Documents | 1 → 1 (+0) | 1 → 1 (+0) | 1 → 1 (+0) | 1 → 1 (+0) |
| LayoutCount | 22 → 409 (+387) | 22 → 328 (+306) | 23 → 97 (+74) | 25 → 428 (+403) |
| RecalcStyleCount | 25 → 1,638 (+1,613) | 29 → 1,328 (+1,299) | 27 → 374 (+347) | 27 → 1,651 (+1,624) |
| TaskDuration (s) | 0.706 → 14.173 (+13.467) | 0.773 → 11.629 (+10.857) | 0.749 → 13.825 (+13.076) | 1.060 → 21.171 (+20.111) |
| ScriptDuration (s) | 0.049 → 0.406 (+0.357) | 0.068 → 0.352 (+0.283) | 0.059 → 0.323 (+0.265) | 0.072 → 0.591 (+0.519) |

Raw Run A JSON evidence (abridged to the measured fields):

```json
{
  "ok": true,
  "phase": "phase3",
  "durationMs": 27088,
  "build": "dist/assets/index-28XfVpcY.js   447.20 kB │ gzip: 123.68 kB",
  "soak": {
    "durationMs": 25287,
    "interactions": 134,
    "drawerCycles": 102,
    "widgetToggles": 32,
    "interactionErrors": [],
    "heartbeat": {
      "advanced": true,
      "beforeLastSimTimestamp": 1793893427512,
      "afterLastSimTimestamp": 1793893442574
    },
    "forecast": {
      "totalCalls": 8008,
      "species": [
        { "speciesId": "puffil", "first": 4, "last": 4, "stable": true, "targetsStable": true, "branchCount": 4 },
        { "speciesId": "droplette", "first": 4, "last": 4, "stable": true, "targetsStable": true, "branchCount": 4 },
        { "speciesId": "ignisrex", "first": 6, "last": 6, "stable": true, "targetsStable": true, "branchCount": 6 }
      ],
      "live": { "speciesId": "egg_solar", "first": 1, "last": 1, "stable": true, "targetsStable": true, "branchCount": 1 }
    },
    "vitals": {
      "after": {
        "nonFinite": [],
        "outOfRange": [],
        "forecast": { "branchCount": 1, "epochProgressPct": 1, "canEvolveNow": false }
      }
    },
    "heap": {
      "before": { "usedBytes": 1414204, "usedMiB": 1.349 },
      "after": { "usedBytes": 1885168, "usedMiB": 1.798 },
      "growthBytes": 470964,
      "growthMiB": 0.449,
      "budgetMiB": 12,
      "withinBudget": true
    },
    "performance": {
      "delta": {
        "JSHeapUsedSize": 470964,
        "Nodes": 23,
        "Documents": 0,
        "LayoutCount": 387,
        "RecalcStyleCount": 1613,
        "TaskDuration": 13.467,
        "ScriptDuration": 0.357
      }
    },
    "errors": {
      "runtimeExceptionCount": 0,
      "consoleErrorCount": 0,
      "ignoredNoiseCount": 0,
      "runtimeExceptions": [],
      "consoleErrors": [],
      "ignoredNoise": []
    }
  },
  "failures": [],
  "cleanup": { "chromeStopped": true, "serverClosed": true, "profileRemoved": true }
}
```

Run B differed only in timing/interaction counts; heap growth was 465,136 B
(0.444 MiB) and all gates passed.

Run C (regression run) still passed every memory/forecast/vitals gate, but failed
the error gate. Its abridged evidence:

```json
{
  "ok": false,
  "build": "dist/assets/index-BKNviSUz.js   447.44 kB │ gzip: 123.70 kB",
  "soak": {
    "durationMs": 25328,
    "interactions": 27,
    "drawerCycles": 17,
    "widgetToggles": 6,
    "heartbeat": { "advanced": true },
    "forecast": {
      "totalCalls": 8008,
      "species": [
        { "speciesId": "puffil", "first": 4, "last": 4, "stable": true },
        { "speciesId": "droplette", "first": 4, "last": 4, "stable": true },
        { "speciesId": "ignisrex", "first": 6, "last": 6, "stable": true }
      ],
      "live": { "speciesId": "egg_solar", "first": 1, "last": 1, "stable": true }
    },
    "vitals": { "after": { "nonFinite": [], "outOfRange": [] } },
    "heap": {
      "before": { "usedBytes": 1406608, "usedMiB": 1.341 },
      "after": { "usedBytes": 1842572, "usedMiB": 1.757 },
      "growthBytes": 435964,
      "growthMiB": 0.416,
      "budgetMiB": 12,
      "withinBudget": true
    },
    "errors": {
      "runtimeExceptionCount": 5,
      "consoleErrorCount": 0,
      "runtimeExceptions": [
        {
          "text": "ReferenceError: expedition is not defined\n    at Wi (http://127.0.0.1:32925/assets/index-BKNviSUz.js:117:14993)\n    ...",
          "url": "http://127.0.0.1:32925/assets/index-BKNviSUz.js"
        }
      ]
    }
  },
  "failures": [
    "interaction errors: Timed out waiting for EXPLORE drawer to open (5000ms) ...",
    "5 unexpected runtime exception(s)"
  ],
  "cleanup": { "chromeStopped": true, "serverClosed": true, "profileRemoved": true }
}
```

Run D (final tree, after the concurrent `expedition`/`deviceLink` fix) was fully
green:

```json
{
  "ok": true,
  "build": "dist/assets/index-CybFl4Lp.js   447.73 kB │ gzip: 124.03 kB",
  "durationMs": 27662,
  "soak": {
    "durationMs": 25336,
    "interactions": 113,
    "drawerCycles": 85,
    "widgetToggles": 28,
    "interactionErrors": [],
    "heartbeat": {
      "advanced": true,
      "beforeLastSimTimestamp": 1793894311230,
      "afterLastSimTimestamp": 1793894326334
    },
    "forecast": {
      "totalCalls": 8008,
      "species": [
        { "speciesId": "puffil", "first": 4, "last": 4, "stable": true, "targetsStable": true, "branchCount": 4 },
        { "speciesId": "droplette", "first": 4, "last": 4, "stable": true, "targetsStable": true, "branchCount": 4 },
        { "speciesId": "ignisrex", "first": 6, "last": 6, "stable": true, "targetsStable": true, "branchCount": 6 }
      ],
      "live": { "speciesId": "egg_solar", "first": 1, "last": 1, "stable": true, "targetsStable": true, "branchCount": 1 }
    },
    "vitals": {
      "after": { "nonFinite": [], "outOfRange": [] }
    },
    "heap": {
      "before": { "usedBytes": 1414132, "usedMiB": 1.349 },
      "after": { "usedBytes": 1906872, "usedMiB": 1.819 },
      "growthBytes": 492740,
      "growthMiB": 0.470,
      "budgetMiB": 12,
      "withinBudget": true
    },
    "performance": {
      "delta": {
        "JSHeapUsedSize": 492740,
        "Nodes": 23,
        "Documents": 0,
        "LayoutCount": 403,
        "RecalcStyleCount": 1624,
        "TaskDuration": 20.111,
        "ScriptDuration": 0.519
      }
    },
    "errors": {
      "runtimeExceptionCount": 0,
      "consoleErrorCount": 0,
      "ignoredNoiseCount": 0,
      "runtimeExceptions": [],
      "consoleErrors": [],
      "ignoredNoise": []
    }
  },
  "failures": [],
  "cleanup": { "chromeStopped": true, "serverClosed": true, "profileRemoved": true }
}
```

The script prints the full JSON to stdout and progress to stderr.

## Findings

### Real bug found and externally fixed: EXPLORE drawer `ReferenceError`

**Symptom:** opening the EXPLORE drawer threw
`ReferenceError: expedition is not defined` and, after a partial fix,
`ReferenceError: deviceLink is not defined` from `src/ui/hub_config.js`. The
drawer never opened.

- **Where:** `src/ui/hub_config.js:199` and `:204` read the free variable
  `expedition`; `:239` reads the free variable `deviceLink`. Both variables are
  declared in `src/main.js` (`const expedition = new ExpeditionEngine(...)` and
  `const deviceLink = new DeviceLink(...)`), but neither was initially passed into
  `getHubConfig(mode, ctx)`. The extracted module has no module-level access to
  them, so `getHubConfig('hub_explore')` throws while building the card list.
- **Repro (browser):** load the app, dismiss the tutorial, click `EXPLORE`.
  `setScreenMode('hub_explore')` → `renderDOMDrawer()` →
  `getHubConfig('hub_explore')` throws before the drawer content is finished.
- **Repro (Node, no browser):** call `getHubConfig('hub_explore', ctx)` with the
  original `ctx` shape. It returned:

  ```text
  ReferenceError: expedition is not defined
  ```

- **Evidence from the regression soak (Run C):** 5 runtime exceptions and four
  5-second timeouts waiting for `#hudPanelDrawer.open` after clicking EXPLORE.
  Full JSON is in the Run C block above.
- **Fix applied by the concurrent owner (not by this task):** `expedition` and
  `deviceLink` were added to the `ctx` object in `src/main.js` and destructured in
  `src/ui/hub_config.js`. The same Node repro then returned `NO ERROR`, and Run D
  passed with 0 runtime exceptions. This task did not modify app source.
- **Cause/timing:** this appeared during the test window when `src/ui/hub_config.js`
  and `src/main.js` were modified (both mtime `10:46:29` local; the fix landed at
  `10:53:08`). Runs A and B predate that extraction and passed; Run C caught it;
  Run D is the post-fix green run. This is exactly the class of regression the
  browser soak is meant to catch.

### Other observations

1. **Weight grew without a practical cap under repeated meat feeding — fixed in Phase 3 integration.**
   In the 30-day care simulation, feeding meat whenever satiety fell below 60
   produced a **227 g** pet by day 30 (an earlier less-careful routine produced
   291 g). `feedMeat()` adds a flat +2 g per meal. This is not a crash or NaN, and
   the storage clamp allows up to 10,000 g, but it is a long-save realism and
   balance risk. It also interacts with the stage-4 penalty branch that looks for
   `weight >= 40 g` (combined with 12+ care mistakes). **Fixed:** `Pet.weightCap`
   now clamps mass by stage (50 g at Baby I, 90 g In-Training, 130 g Rookie,
   180 g Champion, 240 g Ascendant), with a regression test in
   `tests/regressions.test.js`. The soak observation remains as the reason the
   cap was added.

2. **No leak or NaN bug was found in the tested paths.**
   `getEvolutionForecast()` builds a fresh evaluated branch array on every call, so
   mutating the returned array does not affect later calls. The forecast count and
   target order stayed exactly stable across 8,008 browser calls and 15,000+ Node
   calls. Save shape and size stayed stable across 2,000 serialize/sanitize cycles.

### Revision caveat (important for interpreting the numbers)

The workspace was not frozen while these runs were happening. `src/main.js` and
`src/ui/hub_config.js` were modified during the test window, and the four Vite
builds produced different content hashes/sizes:

- Run A: `index-28XfVpcY.js` — 447.20 kB (passed)
- Run B: `index-VJxIuB7B.js` — 447.05 kB (passed)
- Run C: `index-BKNviSUz.js` — 447.44 kB (failed on the EXPLORE regression)
- Run D: `index-CybFl4Lp.js` — 447.73 kB (passed after the fix)

The numbers above should be treated as **v3/current snapshots**, not measurements
of a pinned release commit. Re-run the exact commands on a frozen commit before
using this as a release gate. Run C’s 27 interactions are not a valid memory-soak
sample because the loop kept hitting 5-second drawer timeouts; use Run D for the
memory/regression conclusion.

## Remaining risks

These are the gaps this phase-3 soak deliberately does **not** cover:

1. **Short window, not a multi-hour leak test.** 25 s plus 8,008 forecast calls is
   enough to catch gross array/listener leaks, but a very slow leak (e.g. 10 KB per
   minute) would not reach 12 MiB in this window. A longer soak or heap-snapshot
   diff is still needed for release hardening.
2. **Baseline pet is an egg.** The browser run boots with `egg_solar`, so the live
   pet stays at stage 0 with 1 forecast branch. Stage-4 *rendering* (large sprite
   atlas, 6-branch evolution tree, Champion UI) is not exercised; only stage-4
   forecast calculation is, via constructed `Pet` probes.
3. **Save/reload round-trip is not browser-tested.** Node has no `localStorage`, and
   the browser run autosaves but does not reload. Corrupt/oversized save recovery
   after thousands of autosaves remains a manual/next-phase test.
4. **PWA/service-worker memory is bypassed.** The harness sets
   `Network.setBypassServiceWorker` and disables cache so a stale SW cannot mask a
   bad build. That means SW cache growth and offline memory are out of scope.
5. **Headless-only.** Real mobile Safari/Chrome and low-memory Android devices can
   have different layer/compositor behavior. No device lab run is included.
6. **Performance metrics are descriptive, not gated.** `TaskDuration` and
   `RecalcStyleCount` rose substantially because the soak intentionally drives
   drawers and widget re-renders for 20–25 s while the canvas rAF loop runs. Those
   numbers are reported for trend-watching but are not budget assertions.
7. **The 12 MiB heap budget is coarse.** It is intentionally forgiving of V8
   version/platform variance. Tighten it only after collecting several runs on a
   pinned build and CI machine.
8. **Ignored noise is pattern-based.** Vibrate and PeerJS messages are filtered by
   text/URL regex. A future real error that happens to contain “peerjs” would be
   hidden; keep the ignored list small and review it when adding network features.

## Recommendation

Keep both soak layers in the verification path:

```bash
node tests/soak.test.js && node scripts/soak.mjs
```

The Node test is cheap enough for every test run. The browser soak is a useful
pre-release/performance gate: on the final tree it is green, and during this task
it caught the EXPLORE-drawer regression before it could ship. Keep it in the
pre-release path. Next steps for full confidence: re-run on a frozen build, run it
against a stage-4 save (or hatch/evolve to stage 4 first), then add a save → reload
→ verify mutation test.
