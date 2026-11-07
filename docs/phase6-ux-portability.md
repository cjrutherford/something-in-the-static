# Phase 6 / Objective 4 — UX and Portability Polish

## Problems found

1. **Dungeon search was blind.** The HUD showed a placeholder sigil state and
   no direction. Finding the Warden Sigil was a walk-and-check loop.
2. **Runs had no persistent state outside the expedition screen.** Leaving for
   CARE or STATUS hid the fact that a run was still active.
3. **Saves were silent.** Autosave had no visible status, and a storage failure
   was console-only.
4. **The top bar advertised seven advanced controls before teaching the core
   loop.** Companion modes competed with the pet itself.
5. **iOS motion was never requested.** `DeviceMotionEvent` was wired on load,
   but iOS 13+ requires a user-gesture permission prompt.
6. **Tabs and pop-outs could clobber each other.** `localStorage` used last-write
   wins with no newer-save detection.

## Changes

### Objective compass and warmer/colder feedback

- `DungeonMap.getBearingToRoom(room)` returns distance and cardinal direction.
- `getSigilBearing()`, `getBossBearing()` and `getObjectiveBearing()` follow the
  current floor objective: sigil → guardian → descent point.
- The dungeon HUD shows `★ 3 NE` in the resource strip and bottom command panel.
- Each move now reports resonance:
  - “The sigil resonance grows stronger.”
  - “The sigil resonance fades.”
  - “The sigil is in this room.”

### Persistent run banner

- Leaving the dungeon for the habitat or a drawer shows:
  `🧭 RUN IN PROGRESS — FLOOR 1/5 · Find the Warden Sigil · ★ 2 NE`
- `RESUME` returns to the expedition.
- The banner is suppressed during battles and minigames.
- The drawer measures the header bottom and sets `--drawer-top`, so the banner
  stays visible instead of being covered.

### Save confidence and cross-tab guard

- Added a `💾 SAVED` pill with a last-save timestamp and error/sync states.
- Storage failures raise a toast and a red `⚠️ SAVE FAILED` pill.
- Added a save revision (`AETHERIA_SAVE_REVISION`) and `BroadcastChannel`
  coordination:
  - each successful save increments the revision,
  - a tab that sees a newer revision pauses writes,
  - a persistent `⚠️ SAVING PAUSED` banner offers `RELOAD`,
  - the newer save is never overwritten.
- `loadSavedPet()` adopts the current revision so a reload resumes writes.

### Tools menu

- The top bar is now `TOOLS`, save status, PRONG, SFX and BGM.
- `TOOLS` contains:
  - Konfabulator desklet,
  - companion bubble,
  - always-on-top window,
  - install/widget hub,
  - Motion and Alerts permission buttons with live status.
- Mode buttons still use their original IDs, so integrations and tests keep a
  stable contract.

### Permission flows

- `ExpeditionEngine.requestMotionPermission()` calls
  `DeviceMotionEvent.requestPermission()` from a user gesture on iOS.
- The motion listener is not attached until permission is granted.
- The notification button calls the existing
  `CompanionTelemetry.requestNotificationPermission()`.
- Results are reported through toasts and the Tools status line.

### Discoverability

- Added a field-manual entry for Tools, sensors and save status.

## Evidence

### HUD and Tools

![HUD before and after](/tmp/opencode/compare/phase6_objective4_hud.png)

- Before: seven top-bar controls.
- After: `TOOLS` + `💾 SAVED` + PRONG/SFX/BGM.
- Tools exposes all four companion modes plus motion/alert permissions.

### Dungeon compass

![Dungeon compass before and after](/tmp/opencode/compare/phase6_objective4_dungeon.png)

- Before: placeholder sigil state, no direction.
- After: `★ 1 E` bearing and a resonance hint on movement.

### Run resume banner

![Run resume banner](/tmp/opencode/compare/phase6_objective4_resume.png)

- Shows floor, objective, and live compass bearing.
- The CARE drawer yields below it.

### Automated evidence

- New `tests/save_conflict.test.js`: a stale tab refuses to overwrite a newer
  revision, preserves the newer save, and recovers after reload.
- New dungeon compass test for sigil, guardian and descent bearings.
- New E2E flow: start dungeon → leave to CARE → resume banner → retreat through
  the real confirmation. Banner text observed:
  `🧭 RUN IN PROGRESS — FLOOR 1/5 · Find the Warden Sigil · ★ 3 SW`.
- Visual and canvas baselines refreshed for the new top bar and compass.

## Gate

- `node scripts/lint.mjs` — pass
- `node --test tests/*.test.js` — **102/102**
- `node scripts/e2e.mjs` — **8/8**, 0 failures, 0 runtime exceptions
- `node scripts/smoke.mjs` — pass
- `node scripts/visual.mjs` — 4/4
- `node scripts/canvas-visual.mjs` — 3/3
- root PWA check — **14/14**
- subpath PWA check — **14/14**

## Score impact

| Dimension | Before | After | Δ |
| --- | ---: | ---: | ---: |
| UX & clarity | 9.0 | 9.3 | +0.3 |
| Mechanics & balance | 9.0 | 9.0 | — |
| Deployment | 8.8 | 8.8 | — |
| Portability | 7.7 | 8.1 | +0.4 |
| **Product composite** | **8.8** | **8.9** | **+0.1** |

Engineering/verification remains around **9.6** because the UX changes are also
covered by unit, E2E, visual and canvas gates.

## Remaining caveats

- Tab coordination is a conflict guard, not a transactional merge. One tab is
  still the safe writer.
- The resume banner is not persisted across a full page reload; the dungeon run
  itself is session state.
- iOS permission behavior still needs a real-device pass.
- The dungeon compass helps navigation but does not reveal the full map.
