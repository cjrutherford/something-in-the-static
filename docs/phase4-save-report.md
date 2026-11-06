# Phase 4 — Save / Reload / Backup Integrity Report

Status: **green** (unit + browser harness).

This phase added verification only. No application source, existing test,
script, `package.json`, or `public/` file was modified.

Files added:

- `tests/save_cycle.test.js` — 7 `node:test` cases against the real
  `src/storage.js` and `src/pet.js` save path.
- `scripts/save-cycle.mjs` — dependency-free Node 22 harness that builds
  `dist/`, serves it on an ephemeral `127.0.0.1` port, launches headless
  Chrome over CDP, and drives the real UI.
- `docs/phase4-save-report.md` — this report.

Environment used for the evidence below:

| Item | Value |
| --- | --- |
| Node | `v22.22.1` |
| Chrome | `/usr/bin/google-chrome` (headless `--headless=new`) |
| OS | Linux |
| Date | 2026-11-05 |

## Exact commands

```bash
node --test tests/save_cycle.test.js
node --test tests/*.test.js
node scripts/save-cycle.mjs
```

`node scripts/save-cycle.mjs` prints progress to stderr and a single JSON
summary to stdout. It exits `1` on a failed assertion, a captured runtime
exception, or a fatal error, and removes the temporary Chrome profile and
server in every path.

## Results

### 1. Unit suite

```text
$ node --test tests/save_cycle.test.js
# tests 7
# pass 7
# fail 0
# duration_ms 169.770125
```

Full existing suite with the new file included:

```text
$ node --test tests/*.test.js
# tests 86
# pass 86
# fail 0
# duration_ms 338.953866
```

### 2. Browser harness

```text
$ node scripts/save-cycle.mjs
▶ 1. Boot & tutorial dismissal
  ✓ 1. Boot & tutorial dismissal (2ms)
▶ 2. Inject fixed Baby I fixture and boot from it
  ✓ 2. Inject fixed Baby I fixture and boot from it (146ms)
▶ 3. Real UI care action (Konfabulator FEED)
  ✓ 3. Real UI care action (Konfabulator FEED) (105ms)
▶ 4. UI export produces a checksum-verified .aether payload
  ✓ 4. UI export produces a checksum-verified .aether payload (32ms)
▶ 5. Full page reload preserves the saved companion
  ✓ 5. Full page reload preserves the saved companion (134ms)
▶ 6. Hostile localStorage record is sanitized without a crash
  ✓ 6. Hostile localStorage record is sanitized without a crash (121ms)
▶ 7. UI restore imports the exported backup
  ✓ 7. UI restore imports the exported backup (1264ms)
```

Repeated twice; both runs were green with `runtimeExceptionCount: 0`,
`failureCount: 0`, and `cleanup: { chromeStopped: true, serverClosed: true,
profileRemoved: true }`.

## Coverage

### Unit (`tests/save_cycle.test.js`)

An in-memory `globalThis.localStorage` shim is installed at module load, and
a minimal `document` / object-URL shim is installed only around the export
test, so `exportSaveBackup()` runs its real implementation. No jsdom.

| # | Case | What it proves |
| --- | --- | --- |
| 1 | Single-pet round trip | `autoSave` writes both `AETHERIA_VPET_SAVE` and its `_SIG`, plus the sanctuary record. `loadSavedPet` preserves species, name, satiety, energy, happiness, weight, careMistakes, inventory, dailyQuests, eggWarmthTaps and the exact `stageStartedTimestamp`. A freshly constructed `Pet` keeps them. |
| 2 | Multi-slot sanctuary | Three pets are saved while `AETHERIA_ACTIVE_SLOT` is switched 0 → 1 → 2. Loading each slot returns the right pet; mutating slot 1 and saving does not alter slots 0 or 2; no records are duplicated or dropped. |
| 3 | Hostile record | Stored JSON with `1e999` → `Infinity`, `"NaN"` strings, out-of-range values, HTML names, invalid species, junk quests and hostile inventory is sanitized through `getSanctuaryPets` / `loadSavedPet`. Unknown species falls back to `egg_solar`; all numeric vitals become finite and in range; HTML angle brackets/quotes are stripped; quest objects are filtered/clamped; inventory is clamped; a `Pet` constructed from the result does not throw. |
| 4 | Bad record shapes | `null`, `undefined`, strings, numbers and malformed JSON return `null` instead of throwing. |
| 5 | Export → import round trip | Real `exportSaveBackup()` creates a Blob; the envelope is `{ aetherData, signature }`; `signature` matches the app's checksum; the payload is version `2.0.0` with sanctuary/codex/activeSlot. Clearing all storage and importing restores both pets, the active slot and codex. A payload whose name is changed while keeping the old signature fails with `signature verification failed` and does not replace the good sanctuary. Malformed JSON and a wrong envelope are rejected. |
| 6 | Seven simulated days + reload + one more day | A cared-for Baby I advances 168 simulated hours, saves, reloads with exact `stageStartedTimestamp` / `satietyAccumMs` / `energyAccumMs` / `poopAccumMs`, then advances another 24 hours. All vitals stay finite, accumulators stay in their natural intervals, `careMistakes` stays capped, and the stage epoch is never rewritten by simulation. A second save/load still round-trips. |

### Browser (`scripts/save-cycle.mjs`)

| # | Step | What it proves |
| --- | --- | --- |
| 1 | Boot + tutorial | App reaches `#app[data-booted="true"]`; the tutorial is dismissed through `#btnTutorialSkip` if present. |
| 2 | Fixture boot | A fixed Baby I `puffil` record is written to `AETHERIA_SANCTUARY_PETS` with slot 0, codex and tutorial-seen flags, then the page is reloaded. The live pet is `Puffil`, stage 1, name `TestPuff`, with fixture satiety/inventory/quests/`eggWarmthTaps`/`stageStartedTimestamp`. |
| 3 | Real care action | `#btnKonfabMode` opens the Konfabulator desklet; clicking its FEED control raises satiety, advances the `baby_feed` quest to 2 and auto-saves. |
| 4 | UI export | The SYSTEM drawer's "Export Save Backup" card is clicked. The harness captures the real Blob at `URL.createObjectURL` and the `<a download>` metadata. Asserts: non-empty `application/json` Blob, filename `Aetheria_Backup_YYYY-MM-DD.aether`, signature matches the app algorithm, payload has version `2.0.0`, one sanctuary pet `TestPuff`, matching inventory and codex `puffil`. |
| 5 | Reload survival | Full `Page.reload`. Asserts exact species/stage/name/`stageStartedTimestamp`/`careAccelerationMs`/weight/happiness/inventory/quests/`eggWarmthTaps`/slot/sanctuary length, and a small documented decay window for satiety/energy. |
| 6 | Hostile record | Replaces sanctuary with `1e999` stats, `"NaN"` strings, HTML name/personality, invalid species, junk quests and hostile inventory, then reloads. The app boots, the HUD renders, species becomes `egg_solar`, stats fall back/clamp as documented, quest count is 1, fake discovered species is dropped, and no runtime exception is captured. |
| 7 | UI restore | Opens the SYSTEM "Restore Save Backup" card, intercepts the file-input click, delivers a synthetic `File` containing the previously exported backup to the real `change` handler, and waits for the app's own 1.2 s reload. The restored pet is `TestPuff`/`puffil`/stage 1 with matching inventory, epoch and codex. |

## Evidence

### Reload drift (browser run 2)

```json
{
  "before": {
    "name": "TestPuff", "speciesId": "puffil", "stageLevel": 1,
    "satiety": 70, "energy": 73, "happiness": 73, "weight": 13,
    "careMistakes": 1, "stageStartedTimestamp": 1793725227469,
    "careAccelerationMs": 600000, "eggWarmthTaps": 6,
    "dailyQuestCount": 3,
    "inventory": { "meat": 5, "energyBerries": 4, "ancientRunes": 1, "elementalShards": 2 }
  },
  "after": {
    "name": "TestPuff", "speciesId": "puffil", "stageLevel": 1,
    "satiety": 70, "energy": 73, "happiness": 73, "weight": 13,
    "careMistakes": 1, "stageStartedTimestamp": 1793725227469,
    "careAccelerationMs": 600000, "eggWarmthTaps": 6,
    "dailyQuestCount": 3,
    "inventory": { "meat": 5, "energyBerries": 4, "ancientRunes": 1, "elementalShards": 2 }
  },
  "drift": {
    "satiety": 0, "energy": 0,
    "satietyAccumMs": 0, "energyAccumMs": 0,
    "elapsedWallMs": 125
  }
}
```

### Export envelope (browser run 2)

```json
{
  "size": 1937,
  "type": "application/json",
  "filename": "Aetheria_Backup_2026-11-05.aether",
  "hrefPrefix": "blob:http://",
  "signature": "SIG_7fae6cc1",
  "signatureValid": true,
  "sanctuaryCount": 1,
  "codexKeys": ["egg_solar", "puffil"]
}
```

### Hostile record after sanitization (browser run 2)

```json
{
  "speciesId": "egg_solar",
  "stageLevel": 0,
  "name": "img src=x onerror=alert(",
  "satiety": 80,
  "energy": 100,
  "happiness": 100,
  "weight": 5,
  "careMistakes": 0,
  "inventory": { "meat": 6, "energyBerries": 0, "ancientRunes": 0, "elementalShards": 9999 },
  "questCount": 1,
  "vitalsText": "🔥 WARMTH 0% 🥚 HATCH: 2.0h remaining 🔌 CHARGING 🔮 NEXT: Puffil"
}
```

### UI restore

```json
{
  "file": { "name": "Aetheria_Backup_ui_test.aether", "size": 1937, "fileCount": 1 },
  "name": "TestPuff",
  "speciesId": "puffil",
  "satiety": 70,
  "inventory": { "meat": 5, "energyBerries": 4, "ancientRunes": 1, "elementalShards": 2 },
  "codexPuffil": true
}
```

## Real bugs / risks found

These were found by this harness and **fixed in the Phase 4 integration**.

### 1. `sanitizePetRecord` did not validate accumulator timers, timestamps, or booleans — **FIXED**

`src/storage.js` starts from `{ ...data, ... }` and clamps the documented
numeric vitals, but it never clamps:

- `satietyAccumMs`, `energyAccumMs`, `poopAccumMs`, `neglectAccumMs`,
  `sicknessAccumMs`, `starvationAccumMs`
- `stageStartedTimestamp`, `lastSimTimestamp`, `birthTimestamp`,
  `lastDailyReset`
- boolean-ish flags such as `isDead`, `isSick`, `isSleeping`

A hostile backup or hand-edited localStorage record can therefore reach
`new Pet(record)` with `Infinity` accumulators or a non-numeric timestamp.
Reproduction (`node --input-type=module`):

```js
const raw = JSON.parse('{"speciesId":"puffil","name":"Probe","satiety":70,'
  + '"energy":70,"happiness":70,"satietyAccumMs":1e999,'
  + '"energyAccumMs":1e999,"stageStartedTimestamp":"not-a-date",'
  + '"lastSimTimestamp":' + Date.now() + '}');
const clean = sanitizePetRecord(raw);
const pet = new Pet(clean);
pet.advanceSimulation(1000);
```

Observed:

```text
sanitized accumulators: Infinity Infinity
constructor accumulators: Infinity Infinity
after 1s tick satiety/energy/accums: 0 0 NaN NaN
numeric stage timestamp? false
```

Impact: a tampered record can instantly zero satiety/energy on the next tick
and leave `NaN` accumulators, and can poison evolution-forecast epoch math.
**Fix:** `sanitizePetRecord` now clamps all six metabolic accumulators,
`careAccelerationMs` and the four lifecycle timestamps; `"false"` no longer
becomes truthy for `isDead`/`isSick`/`isSleeping` or quest completion. A
regression test was added in `tests/regressions.test.js`.
The same gap lets `isDead: "false"` (a truthy string) make the companion count
as dead:

```text
isDead value: "false" truthy: true tick: null
```

The browser harness confirms ordinary hostile *stat* inputs are sanitized and
do not crash, but this timer/flag gap is outside that protection. Suggested
direction now applied: accumulators are capped at 7 days, timestamps at a
normalize booleans with `Boolean(...)` inside `sanitizePetRecord`, or
normalize them in the `Pet` constructor.

### 2. The local save signature was written but never verified on load — **FIXED**

`autoSave()` writes `AETHERIA_VPET_SAVE_SIG`, but `loadSavedPet()` reads
`AETHERIA_SANCTUARY_PETS` or `AETHERIA_VPET_SAVE` without ever comparing the
signature. Only `importSaveBackup()` verified its envelope checksum.
**Fix:** `loadSavedPet()` now refuses a legacy `SAVE_KEY` record whose stored
`_SIG` does not match; sanctuary records remain sanitized at the boundary.

Reproduction (clear the sanctuary so the legacy `SAVE_KEY` fallback is used):

```text
signature stored: SIG_0e81c4b3
expected after tamper: SIG_241d7f08
loaded name (signature never checked): Tampered
```

Impact: accidental local corruption is still bounded by
`sanitizePetRecord`'s numeric clamps, but the "tamper-evident" property
described in `src/storage.js` is not enforced on local load. If this is meant
to be a security boundary, it is not one; if it is meant to be an accidental
corruption check, the load path should verify it. (The checksum itself is a
fast 32-bit non-cryptographic hash with a public salt — see the source comment
— so it is tamper-evident at best, not tamper-proof.)

## Limitations

- **Time drift:** the browser harness compares snapshots separated by a real
  reload (125–128 ms in the evidence runs). Integer satiety/energy are allowed
  to decay by up to 2 points; accumulators are checked as ranges rather than
  byte-equality because `Pet` catch-up consumes real wall time. The unit
  seven-day test asserts exact accumulator equality only because it loads and
  reconstructs synchronously, below the 1000 ms catch-up threshold.
- **localStorage origin:** browser evidence runs against an ephemeral
  `http://127.0.0.1:<random-port>` origin in a throwaway Chrome profile. It
  does not cover a user's real profile, a different origin (e.g. a deployed
  HTTPS host), quota exhaustion, or private-mode storage behavior.
- **No real file dialog / download folder:** the export is triggered by the
  real SYSTEM card but the Blob is captured at `URL.createObjectURL` and the
  `<a download>` metadata is recorded; no OS download folder is watched. The
  restore is triggered by the real SYSTEM card, but the file-input click is
  intercepted and a synthetic `File` is dispatched to the real `change`
  handler; the native file picker is not exercised.
- **Headless / audio:** WebAudio, haptics, canvas rendering and visual
  appearance are not asserted beyond the HUD text being non-empty. A headless
  audio stack can differ from a desktop browser.
- **Unit storage is a shim:** `tests/save_cycle.test.js` uses an in-memory
  `localStorage` implementation with `getItem`/`setItem`/`removeItem`/`clear`.
  It exercises the app's storage branch and serialization logic, not the
  browser's quota/eviction behavior; the CDP harness covers the real browser
  origin for one Chrome version.
- **Single Chrome build:** only the installed `/usr/bin/google-chrome` was
  tested. No Firefox/Safari/mobile browser matrix.
- **Node WebSocket:** the harness is dependency-free, but driving CDP needs a
  global `WebSocket`. It ran on Node 22.22.1 without flags; Node 20 needs
  `--experimental-websocket` (the script fails fast with that message
  otherwise).
- **Backup checksum scope:** the checksum covers `aetherData`, so a
  well-formed but malicious `aetherData` payload still reaches
  `sanitizePetRecord`. The import path correctly rejects a changed payload
  without a re-signed checksum, but the checksum is not a secret-key MAC.

## Notes on what was deliberately not changed

- `scripts/e2e.mjs` was read for the CDP/build/serve pattern and left
  untouched.
- `src/storage.js`, `src/pet.js`, `src/main.js`, `package.json` and
  `public/` were not modified. The findings above are reported for a separate
  change, with the reproduction commands available.
