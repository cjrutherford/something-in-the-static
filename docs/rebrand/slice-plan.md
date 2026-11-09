# Execution Slices and Quality Gates

Each slice is independently shippable and reversible. A slice does not start until its predecessor's gate is green. Nothing in this plan changes a frozen identifier from [`compatibility-matrix.md`](compatibility-matrix.md).

---

## R00 — Baseline and world inventory ✅ done

**Deliverable:** reproducible baseline.
**Evidence:** `docs/rebrand/00-live-audit.md` §3–4.

- `npm run docs:world` regenerates with only a timestamp diff.
- 142/142 tests, lint, smoke, e2e all green.
- 113 species, 7 elements, 6 eggs, 6 dungeon families planned, DRAGON proven non-combat.

**Rollback:** none needed.

---

## R01 — Impact map and compatibility strategy ✅ done

**Deliverable:** exhaustive classification + decision matrix.
**Evidence:** `docs/rebrand/rebrand-inventory.csv` (346 rows, 0 unknown), `migration-ledger.md`, `compatibility-matrix.md`.

**Gate:** owner approves the ledger rows marked `proposed` before R02.
**Rollback:** none needed.

---

## R02 — Centralized brand copy and tokens ✅ done

**Deliverable**

- `src/brand.js`: single source of product name, short label, world terms, and UI label strings.
- All public copy reads from it. No literal `Aetheria` remains in display paths.
- `Aether Gems`, `Aether Blast`, etc. resolved per L05–L07 (either kept deliberately or mapped once).
- New-save companion default decided (N01); stored names untouched (N03).

**Acceptance**

- `git grep -i ELSwhere aetheria` in `src/`, `index.html`, `public/manifest.json` returns only frozen identifiers and archive docs.
- Brand strings are pure data; no behavior branches on the name.
- `Aether` in-world terms either preserved with a documented decision or migrated once in `brand.js`.

**Evidence**

- Unit test: brand constants exported and stable.
- Snapshot: HUD + tutorial + codex + widget hub with new copy.
- Responsive title check at 320, 390, 768, 1280 px.

**Rollback:** revert `brand.js` adoption; saves and IDs untouched.

---

## R03 — Brand asset pilot ✅ done

**Deliverable**

- 16, 24, 32, 48 px favicon set from the supplied icon masters.
- 192 and 512 px PWA marks + maskable safe-area variant.
- Android adaptive foreground/background + `ic_stat_aetheria` replacement *at the same resource name*.
- Desktop window/taskbar icon.
- Bubble-legible crop (status bar height, circular mask).
- **One** existing species design sheet derived from its current procedural sprite — no retroactive creature replacement.

**Acceptance**

- `python3 scripts/validate_assets.py` passes on the reviewed copy.
- Readability matrix: long title vs `In the Static` at 16px, 320px-wide, Android bubble, desktop taskbar, PWA install sheet.
- Dark and light previews; contrast ratios recorded.
- Every asset has alt text, licence/provenance, and a reduced-motion alternative where animated.

**Evidence**

- `art-source/something-in-the-static/` reviewed workspace with manifest.
- Screenshot set listed below.

### Pilot screenshot plan

| # | Surface | Viewport | Why |
|---|---|---|---|
| 1 | Boot / HUD | 1280×900 | desktop window identity |
| 2 | Boot / HUD | 390×844 | phone portrait, title fit |
| 3 | Boot / HUD | 320×568 | minimum width, short-label overflow |
| 4 | Tutorial step 1 | 390×844 | new-name copy |
| 5 | Codex encyclopedia | 1280×900 | `Signal Codex` label |
| 6 | Widget hub | 460×700 | desklet branding |
| 7 | Bubble orb | 320×480 | circular crop legibility |
| 8 | PWA install sheet | Android | icon + short_name |
| 9 | Android launcher | device | `app_name` |
| 10 | Android notification | device | channel name + small icon |
| 11 | Desktop taskbar/tray | Wayland | icon at real size |
| 12 | Offline page | 390×844 | service-worker shell copy |

Baseline the same 12 frames before R02, then diff after each slice; intentional diffs must be listed in the slice PR.

**Rollback:** assets are additive under `art-source/`; production copies are swapped per-file.

---

## R04 — Web / PWA migration ✅ done

**Deliverable:** display-only rename shipped to `index.html`, `public/manifest.json`, `public/sw.js` offline page.

**Hard constraints**

- `manifest.id`, `scope`, `start_url` stay `./`.
- Cache prefix stays `aetheria-vpet-`.
- `data-aetheria-offline` and `AETHERIA_NOTIFICATION_ACTION` unchanged.

**Acceptance**

- Fresh install, then update over an existing install: same app, saves intact.
- Airplane-mode relaunch serves the cached HUD.
- Notification action still routes.
- Short label decision recorded (approve or reject `In the Static`).

**Evidence:** `npm run pwa:check`, `npm run e2e`, install/update screen recording, offline screenshot.

**Rollback:** revert the three display files; caches self-heal on next activate.

---

## R05 — Desktop and Android migration ✅ done

**Deliverable:** display labels on Electron + Capacitor.

**Order of operations (must not be reordered)**

1. Add `app.setPath('userData', path.join(app.getPath('appData'), 'Aetheria V-Pet Neo'))`.
2. Prove an upgraded install still shows the old save.
3. Only then change `APP_NAME` / `productName`.
4. Confirm `appId`, `aetheria://`, and artifact naming.
5. Android: change `app_name` / `title_activity_main` / channel **display** name only; keep `applicationId`, package, plugin name, channel id, icon resource name.

**Acceptance**

- `dpkg -i` upgrade over the previous deb keeps `~/.config` data.
- AppImage boots at `aetheria://bundle/index.html`.
- Android `adb install -r` upgrade keeps WebView storage and bubble channel.
- Release audit passes.

**Evidence:** `npm run audit:release`, upgraded-install screenshots, `adb shell` channel dump before/after.

**Rollback:** revert display strings; userData path is unchanged by design.

---

## R06 — Narrative integration ✅ done

**Deliverable:** The Static / The Drift / Driftfall / Resonance / Warden / Sanctuary vocabulary in discoverable lore, with the three competing egg-origin explanations coexisting.

**Acceptance**

- No copy asserts a solved egg mystery.
- Dragon appears as a lineage, never an eighth element glyph.
- All new lore is optional and discoverable; the core loop is unchanged.
- Localization-ready strings (no concatenated sentences).

**Evidence:** lore index, codex snapshots, element/lineage glyph sheet.

**Rollback:** lore content is additive.

---

## R07 — Rebrand acceptance release ⚠️ partial

**Deliverable:** proof the rebrand is save-safe and distribution-safe.

**Acceptance**

- `tests/fixtures/legacy-save-v2.0.0.aether` imports into the rebranded build with name, slots, codex, boutique, keymap, and signature intact.
- 12-frame screenshot set matches the approved brand.
- Store metadata, installer names, and in-app name agree.
- Old install → new install upgrade path demonstrated on web, Linux desktop, Android.
- Rollback rehearsal: revert copy module, confirm saves still load.

**Evidence:** `npm run verify`, fixture test output, upgrade recordings, rollback recording.

---

# Content slices (separate approval track)

| Slice | Deliverable | Gate | Depends on |
|---|---|---|---|
| C00 | Live 113-form graph audit | ✅ **done** — 113/113 reachable, 0 dangling, 0 cycles, 0 orphans, DRAGON lineage-only | — |
| C01 | Versioned content + lineage model | ✅ **done** — eight lineages, Dragon lineage-only, content version | R01 |
| C02 | Driftfall fairness prototype | ✅ **done** — engine, persistence, inbox UI, seeded tests | C01 |
| C03 | Six dungeon family registry | ✅ **done** — six families, all zones mapped | C01 |
| C04 | One Astral vertical slice | ⚠️ **partial** — Prism Reach, sigil/guardian, extraction; reward/lore and balance sign-off open | C03 |
| C05 | Season manifests + challenge rules | ✅ **done** — schema, validator, draft Season 1; rollback drill open | C03 |
| C06 | Species asset/content pipeline | ✅ **done** — validator, 119 sheets, checklist, CI | R03 |
| C07 | First small roster batch | ⚠️ **partial** — six-form Astral branch playable; art is procedural, balance untuned | C06 |
| C08 | Season 1 plan | ❌ **not started** — capacity, art QA and batch cadence | C05, C07 |

**Roster note:** expansion target is 240 forms at 12/12/42/70/62/42. Current 113 is frozen in place; no bulk generation of 127 species or 240 images. Every new form needs a design sheet before its sprite.

---

# Stop-work conditions

Pause and request approval if a change would:

- touch any frozen identifier in `compatibility-matrix.md`;
- move the Electron `userData` directory;
- alter `pet.name` for existing saves;
- add an eighth combat element or edit the type table;
- rename `Eternity Aether-Wyrm` or its id;
- ship unapproved art as final;
- expand the roster without a C06/C07 batch;
- rewrite archive docs.
