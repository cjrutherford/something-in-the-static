# Phase 7 — First-Run and Everyday Usability

**Executed:** 2026-11-14
**Baseline:** `c3de4e1` (rebrand, 113 forms, Prism Reach, 198 tests)
**Purpose:** close the gap between a feature-complete codebase and an app a new
player can understand, start, name and return to without waiting or guessing.

---

## 1. What was actually wrong

The release gates were green and the content plan was mostly delivered, but a
cold read of the running app exposed six usability problems:

| # | Problem | Impact |
|---|---|---|
| 1 | A new save starts at a **2-hour egg** with no way to begin play immediately. | Most new players close the app before their first hatch. |
| 2 | Daily bounties, the next stage milestone and food inventory were buried in **STATUS → tab 2**. | The home screen had no visible goal, so the loop felt idle. |
| 3 | There was **no way to rename a companion**; every pet was `Nova`. | The core fantasy of a virtual pet was missing its most personal verb. |
| 4 | Developer time-travel cards sat in the normal **SYSTEM** menu. | The shipped app looked like a debug build. |
| 5 | The evolution ceremony summary **overflowed the card on phones**. | A celebratory moment looked broken at 390 px. |
| 6 | `npm run dev` watched native build output and hit **inotify ENOSPC**. | The dev loop died on a clean Linux machine. |

---

## 2. What shipped

### 2.1 First Light (one-time onboarding hatch)

- New `Pet.useFirstLight()` and `canUseFirstLight` in `src/pet.js`.
- Completes the egg's epoch, satisfies the 25-step/shell-warmth recipe,
  grants the ritual Bond XP and closes the egg bounties.
- Persisted as `firstLightUsed` in the save envelope and sanitised at the
  storage boundary; each companion can spend it once.
- Offered in the tutorial's final step (`✨ HATCH NOW`) and as a highlighted
  home pill (`✨ FIRST LIGHT · HATCH`).
- Never changes `STAGE_EPOCHS_HOURS`; later stage epochs keep their full length.

![First Light on the home HUD](evidence/phase7/01-home-first-light-desktop.png)

![First Light opens the hatch recipe](evidence/phase7/02-first-light-evolve.png)

### 2.2 Home goal rail

- New `src/ui/goal_strip.js` + `goal_strip.css`.
- Shows the first open daily bounty, the next stage milestone and the care
  inventory (meat, berries, shards, runes).
- Clicking a chip opens the matching STATUS tab.
- Hidden during canvas play (battle, dungeon, drills, ceremony) so the game
  keeps its full vertical space.
- Compact mobile rules drop the milestone and supply chips below 760 px and
  460 px.

### 2.3 Companion rename

- New `src/ui/rename_modal.js`, `companion_name.js` and `rename_modal.css`.
- Opened from the pencil next to the companion name in **STATUS**.
- In-game card with focus trapping, Enter-to-save, Escape-to-cancel and inline
  validation. No native prompt.
- Input is stripped of markup, control characters and unsafe quoting, then
  capped at 24 characters.
- The name is written to the active sanctuary slot and survives evolution,
  save import/export and reload.

![Companion rename card](evidence/phase7/03-rename-card.png)

### 2.4 Return brief

- New `src/ui/away_summary.js`.
- After a break of 10 minutes or more, the sanctuary log and a toast report the
  time away, satiety/energy change, epoch gain and whether evolution is ready.
- Skipped on a first run so it cannot collide with the tutorial.

### 2.5 Finished-product cleanup

- Developer fast-forward is now gated behind `?dev=1` in
  `src/ui/system_dev_tools.js`; `?dev=0` clears the flag. The e2e suite now
  exercises the player-facing First Light path instead.
- Evolution ceremony text reflows to two lines below 520 px so the ability and
  stat lines stay inside the card.
- Sanctuary slot tabs use a short first word (for example `1. Solar`) with the
  full species name in the tooltip, instead of clipping mid-word.
- `vite.config.js` ignores `android/`, `dist-desktop/` and `release/`, so the
  dev server no longer exhausts file watchers.
- The shared confirmation card moved to `src/ui/confirm_modal.js` to keep the
  app shell under its line budget.

![Status dashboard after rename](evidence/phase7/04-status-renamed.png)

![Mobile home with the goal rail](evidence/phase7/01-home-first-light-mobile.png)

---

## 3. Verification

| Gate | Result |
|---|---|
| `npm run lint` | pass |
| `node --test tests/*.test.js` | **205 / 205** (7 new usability tests) |
| `npm run build` | pass |
| `npm run smoke` | pass |
| `npm run e2e` | **8 / 8**, 0 runtime exceptions |
| `npm run visual` | **4 / 4** after intentional baseline update (goal rail + First Light) |
| `npm run canvas:visual` | **3 / 3** (canvas baselines unchanged) |
| `npm run device:matrix` | 9 viewports, **89 / 89** |
| `npm run pwa:check` | pass |
| `npm run save:cycle` | pass |
| `npm run validate:content` / `validate:seasons` | pass |

The visual baseline update is intentional: the home HUD now carries the goal
rail and the First Light pill. Canvas scenes were deliberately excluded from
the baseline change by hiding the rail in gameplay modes.

---

## 4. Still open

- C08 Season 1 capacity and batch cadence (content, not usability).
- C04 Prism Reach reward/lore balance sign-off.
- Per-species sprite masters remain procedural by decision.
- Real iOS/store signing and manual screen-reader sign-off.
- Multi-tab saves still use a conflict guard rather than a transactional merge.

These are expansion and release-operation items, not blockers to a usable
single-player app.
