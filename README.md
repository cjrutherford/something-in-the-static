# Something in the Static

[Explore the field journal](https://cjrutherford.github.io/something-in-the-static/) · [Play on GitHub Pages](https://cjrutherford.github.io/something-in-the-static/play.html) · [Builds](https://github.com/cjrutherford/something-in-the-static/actions) · [Releases](https://github.com/cjrutherford/something-in-the-static/releases)

Something in the Static is a long-running virtual pet and monster-raising companion built as a
vanilla ES-module web app with an HTML5 canvas habitat, a deep conditional
evolution web across 119 species, rogue-lite expeditions, arena battles, and
desktop/mobile companion modes.

[Sanctuary sync and recovery](docs/sanctuary-sync.md) covers optional Optimistic Tanuki sign-in, offline play and server setup.

## Quick start

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm test         # node --test tests/*.test.js
npm run smoke    # headless Chrome startup smoke test (uses dist/)
npm run preview  # preview the production build
```

Node.js **22+** is required. Local play works offline. Saves live in `localStorage`
and can be exported/imported as `.aether` files from **SYSTEM → Export/Restore**.
Hosting instructions for root, subpath, GitHub Pages, Netlify, Vercel and Docker
are in [`docs/deployment.md`](docs/deployment.md).

Developer time controls are hidden from the normal menu. Append `?dev=1` to the
URL (or run the e2e harness, which exercises the player-facing First Light path
instead) to expose the +2h/+1d/+7d fast-forward cards; `?dev=0` hides them again.

## Upgrading from an earlier version

Players running `v1.0.0–v1.2.1` do not yet have in-app update notifications. Upgrade once per device to receive automatic update alerts going forward:

- **Web / Installed PWA:** Open or reload [GitHub Pages](https://cjrutherford.github.io/something-in-the-static/play.html). The service worker refreshes in the background while preserving your local sanctuary save.
- **Android (Official Signed APK):** Download the latest `SomethingInTheStatic-<version>.apk` from [Releases](https://github.com/cjrutherford/something-in-the-static/releases/latest) (or the [Upgrade Hub](https://cjrutherford.github.io/something-in-the-static/#download)) and install it directly over your previous official APK to keep your save.
- **Android (Upgrading from a Debug APK):** Android cannot upgrade a debug build in place. Open **System → Export Save Backup** (or connect Sanctuary Sync) and confirm the `.aether` file is safe outside the app **before** uninstalling, then install the official signed APK and use **Restore Save Backup**.
- **Linux Desktop (AppImage / `.deb`):** Download the new `.AppImage` or `.deb` from [Releases](https://github.com/cjrutherford/something-in-the-static/releases/latest). Your Electron user-data save directory stays intact across upgrades (exporting a `.aether` backup first is still recommended).
- **Future updates:** Once updated past `v1.2.1`, future releases notify you directly in-app and can also be checked manually from **Tools → Check for Updates**.

To generate release notes or a shareable community announcement from `src/release_notes.js`, run:

```bash
node scripts/release-notes.mjs --format github
node scripts/release-notes.mjs --format announce
```

## Game loop

- Egg → Baby I → In-Training → Rookie → Champion → Ascendant, with real-world
  epochs of 2h → 36h → 7d → 35d → 90d → eternal.
- **Driftfall.** Warm and name the egg that reaches your window, or leave it to rest.
  Use **+ Egg → Scan the Drift** to find more companions. Pending eggs wait
  without aging. Claiming a shell affects later arrivals even after it evolves.
- **First Light.** A brand-new companion can spend a one-time ritual to hatch
  its egg immediately instead of waiting out the two-hour incubation. It never
  changes the stage table, and later stage epochs are untouched.
- **Rename your companion** from **STATUS → ✏️**; the name is stored in the
  slot and carried through every evolution.
- Care for satiety, energy, happiness and hygiene; sleep slows metabolism by 70%.
- **Warden Dungeons** are real floor crawls: find the sigil, unseal the guardian, defeat it, then descend or extract. Lantern fuel drains with movement; campfires and springs refill it. A retreat or defeat keeps half of the run's shards and runes and **deducts the lost half from inventory**; extraction keeps the full haul.
- **Season 1 — Far Harmonics.** Prism Reach adds a six-form Astral branch, the Aether-Wyrm guardian, the *Far Harmonics* Warden dossier and the **Harmonic Resonance** challenge: extract after defeating a guardian without ever extinguishing the lantern. Season records are additive save data.
- **Food is consumable.** Protein Meat and Agility Berries decrement on each feed; a daily supply drop (+4 each) and dungeon forage prevent soft-lock.
- **Daily care streak.** The first care action of each local day advances a persistent streak with milestone rewards at 3, 7, 14 and 30 days. The care hub and status panel show the current and best streak.
- **Stage milestones.** 25/50/75/100% of each stage epoch grant one-time supplies, shards and Bond XP. The status dashboard tracks claimed / next / locked milestones.
- **Dungeon risk beats.** Trapped Halls offer a three-wire disarm puzzle, and Elite Arenas force a stronger duel that cannot be pacified.
- **Tactical combat.** Attacks build Focus, Guard builds two and blunts the next hit by 65%, and Specials spend three. Rivals cycle through attack, hex, charge, heavy and brace intents; hex burns unless guarded, brace halves the next damaging hit, and a rival below 35% HP enrages for +25% damage and an accelerated cycle.
- **Guard Timing Drill.** A three-round TRAIN activity reads the same telegraph and rewards blocks with DEF, SPI, Discipline and epoch acceleration.
- **Combo Sequence Drill.** A memory drill with growing three-to-five-rune sequences, repeat inputs and SPI/SPD progression.
- **Training mastery.** Guard and Combo drills persist best score, run count and Bronze/Silver/Gold rank in the TRAIN hub and drill HUD.
- Training, nursery activities, expeditions, arena wins and relics accelerate
  the current stage and steer which evolution branch unlocks.
- Evolution requires both a completed epoch **and** the visible branch recipe
  (diet, stats, care, training, exploration, bond). Neglect can trigger penalty
  mutations; failed forms can rewind to the previous checkpoint.
- The sanctuary window follows the companion’s spectrum. On wide screens,
  **Tools → Habitat Readings** shows detailed telemetry and the activity log.
  **System → Signal Codex** holds the field guide and individual observations.
- The home HUD keeps the next daily bounty, the next stage milestone and your
  care inventory visible at a glance; tapping either chip opens the matching
  STATUS dashboard.

## Desktop and Android test builds

```bash
npm run build:desktop    # Linux AppImage + deb in release/desktop
npm run build:android    # Android debug APK (needs Java 21 + Android SDK)
npm run package:release  # collect installers in release/ with checksums
```

The desktop client is Electron with a dedicated `aetheria://` app protocol (kept
stable across the rebrand so packaged installs and saves continue to work). The
Android client is a Capacitor 8 shell. In the signed APK, tap **✦ Float** beside the companion slots and allow display over other apps to let your companion wander. Tap to open the DigiVice with the full game over other apps. Double-tap to return to the sanctuary. **Tools → Install / Widget Hub → Add Habitat** adds an animated home-screen shortcut. For local test builds, see [`docs/native-status.md`](docs/native-status.md).

## Quick playtest

Run `npm run playtest` to open a development sanctuary on `http://127.0.0.1:5198/`. The first launch on an empty origin supplies two Sproutlets, Fern and Echo. Existing saves take precedence. A fresh private browser session gives you another run without clearing data.

1. Inspect the glass shell together. Echo every second chirp. Replay the call or return later if you like.
2. Open **System → Signal Codex → Life with Fern**, then switch to Echo to see the other side of the visit.
3. Compare the hearts on the two CARE menus. Let each pet sleep and tap it to move its resting spot. Wake it to remember that choice.
4. Choose **Tools → Arrange a sitter**, reload and end the visit. The Linux desktop pet is available separately in the Electron build.

## Returning home

After 30 minutes away an awake, hatched companion can bring a small find to the sill. Choose **Inspect**, watch the keys light up or listen to the chirps, and answer the pattern. **Replay** repeats the call and **Later** keeps the find. In **System → Signal Codex**, open **Life with your companion**. Try taking the same companion through the matching expedition sigil.

Three of the five most recent choices establish a favorite food, activity or sleeping spot. A pet can change its mind. When two awake, living companions have hatched, one can visit the other during a discovery. A second visit leaves exchanged keepsakes in their journals. On the third visit they introduce their own alternating chirp game.

Use **Tools → Arrange a sitter** before a trip. It protects every slot until you end the visit. Growth continues. Regular illness and hunger rules apply outside a visit. **Tools → Enable alerts** opts into quiet discovery reminders. See [installed companions](docs/native-status.md) for platform limits.

## World reference

The canonical inventory for worldbuilding and branding is generated from the
live data:

- [`docs/world-reference.md`](docs/world-reference.md) — elements, stages, eggs,
  all 119 creatures with evolution targets, zones, dungeon rooms and arena
  challengers.
- [`docs/world-reference.json`](docs/world-reference.json) — the same data in a
  machine-readable form.

Refresh it after changing species, zones, rooms or challengers:

```bash
npm run docs:world
```

Season 1 illustration masters are editable SVG files with transparent 2048×2048
renders. Rebuild them and the review contact sheet with:

```bash
npm run illustrations:build
npm run illustrations:sheet
npm run sheets:build
```

Run `npm run balance:prism` for the seeded route and combat checks. See the [design follow-up](docs/design-follow-up.md) for their limits.

The drafts and the approval flow are documented in
[`docs/rebrand/11-season1-illustration-pass.md`](docs/rebrand/11-season1-illustration-pass.md).

## Architecture

| Module | Responsibility |
| --- | --- |
| `src/main.js` | App shell, HUD, pointer/keyboard input, screen routing, orchestration |
| `src/pet.js` | Deterministic metabolism, care actions, quests, evolution execution |
| `src/evolution.js` | Declarative evolution branches + live forecast for all species |
| `src/creatures.js` | 119 species definitions and seven eggs across six arrival families |
| `src/renderer.js` | Canvas habitat, minigames, battle, ceremony and dashboard renderers |
| `src/highres_sprites.js` | Procedural 32×32 pixel-art sprite engine |
| `src/adventure.js`, `src/dungeon_generator.js` | Expeditions, dungeon rooms, trap/elite verbs and the loot ledger |
| `src/dungeon_families.js` | Six family registry, zone mapping and Bio-Hazard anomaly overlay |
| `src/seasons.js` | Season manifests, challenge registry and access validation |
| `src/season_records.js` | Bounded Warden/dossier/challenge discovery records |
| `src/lore.js` | Egg-origin accounts, Warden dossiers and world glossary |
| `src/motion.js` | Permission-gated device motion and stride detection |
| `src/battle.js` | Turn-based combat engine, Focus/guard/telegraph/hex/brace/enrage rules and NPC challengers |
| `src/guard_drill.js` | Guard Timing Drill round flow, scoring and reward tiers |
| `src/combo_drill.js` | Combo Sequence Drill generation, input scoring and reward tiers |
| `src/training_drills.js` | Guard and combo drill controllers, timers and rewards |
| `src/training_mastery.js` | Persisted drill ranks, best scores and run counts |
| `src/telemetry.js` | Battery/network/circadian telemetry, speech and ambient buffs |
| `src/widget.js` | Konfabulator desklet, Document PiP and mobile bubble modes |
| `src/widget_actions.js` | Shared action vocabulary for desklet, bubble and notification controls |
| `src/a11y.js` | Focus trapping, focusable-element discovery and reduced-motion helpers |
| `src/ui/overlays.js` | Safe HTML escaping, modal focus trap/initial focus |
| `src/ui/runtime_status.css` | Tools, save-status and runtime-banner styling |
| `src/ui/toast.js` | Visual toast + isolated screen-reader live region |
| `src/ui/habitat_rails.js` | Desktop telemetry rail + persistent sanctuary log |
| `src/ui/hub_config.js` | Data-driven CARE / TRAIN / EXPLORE hub cards |
| `src/ui/widget_hub.js` | Desktop widget / companion bubble launcher modal |
| `src/ui/status_view.js` | Status, vitals, bounty and lineage dashboard markup |
| `src/ui/evolution_view.js` | Evolution-tree branch/recipe markup |
| `src/ui/codex_view.js` | Codex species-detail markup |
| `src/ui/tutorial.js` | Driftfall introduction and replayable guide |
| `src/ui/goal_strip.js` | Home bounty, milestone and care-supply rail |
| `src/ui/rename_modal.js` | In-game companion rename card |
| `src/ui/away_summary.js` | "While you were away" return brief |
| `src/ui/system_dev_tools.js` | URL-gated developer time controls |
| `src/ui/confirm_modal.js` | Shared destructive-action confirmation card |
| `src/ui/runtime_status.js` | Tools menu, save status, permission prompts and run/sync banners |
| `src/ui/p2p_panel.js` | Prong communicator and incoming-challenge modals |
| `src/p2p_trust.js` | Bounded 90-day trusted-peer allowlist |
| `src/render/habitat.js` | Elemental backgrounds, holo-pedestal, foreground and vignette |
| `src/render/combat.js` | Battle HUD and Guard Drill canvas rendering |
| `src/render/combo_drill.js` | Combo Sequence Drill canvas rendering |
| `src/p2p_protocol.js` | Versioned P2P envelopes, type allowlist, size/rate validation |
| `src/storage.js` | Save schema, checksums, sanitisation and backup import/export |
| `src/sound.js` | Web Audio chiptune SFX and ambient BGM |
| `src/style.css` | Glass HUD, responsive layout, accessibility/reduced-motion rules |
| `public/sw.js` | PWA service worker: network-first navigation, stale-while-revalidate assets |

## Testing

The test suite covers deterministic metabolism, the evolution graph and
forecast, renderer view contracts, telemetry speech/environment data, widget
geometry, dungeon movement, save sanitisation and evolution-branch immutability.

```bash
node --test tests/*.test.js
node scripts/smoke.mjs      # headless Chrome startup + a11y contract
node scripts/e2e.mjs        # dependency-free CDP interaction suite
node scripts/pwa-check.mjs  # manifest, cache, offline boot and 503 fallback
npm run pwa:check:subpath   # same checks under /aetheria-test/
npm run verify:deploy       # root + subpath checks, then restore a root dist/
node scripts/soak.mjs       # browser heap + heartbeat + branch-growth soak
node scripts/visual.mjs     # 4-scene visual regression against committed baselines
# npm run verify runs the full gate
```

## Verification gates

- `npm test` — unit tests (metabolism, evolution, telemetry, dungeon sigil/boss/floor flow, compass bearings, trap/elite verbs, daily streak and stage milestones, Focus/guard/telegraph combat, hex/burn/brace/enrage intents, Guard and Combo Drill scoring, training mastery ranks, motion permission gates, loot-ledger/retreat invariants, save conflict guard, widget geometry, save/sanitize round-trips, P2P protocol + trust store, soak invariants, First Light, home goal rail, away brief, season records, challenge rewards, illustration masters, accessibility contracts).
- `npm run lint` — release policy checks (no native dialogs/eval, source budgets, required artifacts, bundle budgets).
- `npm run smoke` — startup and accessibility-contract smoke test.
- `npm run e2e` — 8 interaction tests: boot, arrival and naming, First Light hatch, evolution tree, dungeon resume/retreat, widget feed, 390px geometry and AX-tree names.
- `npm run pwa:check` — 14 checks: manifest, precache, network-first, offline boot, 503 fallback.
- `npm run pwa:check:subpath` — the same 14 checks against a `/aetheria-test/` build, including scoped worker and subpath manifest URLs.
- `npm run soak` — 25s browser soak; heap budget 12 MiB, branch growth and heartbeat checks.
- `npm run visual` — 4-scene HUD/DOM visual regression against committed baselines.
- `npm run canvas:visual` — 3-scene deterministic canvas regression (virtual-time frozen).
- `npm run device:matrix` — 9-viewport / 89-check mobile, touch, forced-colors, reduced-motion and installability matrix.
- `npm run save:cycle` — browser save/reload, export/import and hostile-record round-trip.
- `npm run verify` — all of the above in sequence.
- `npm run audit:release` — version, Capacitor, Android plugin, CSP, manifest and APK artifact audit (run after the Android build).

Phase 3 evidence lives in `docs/phase3-performance-report.md`, `docs/phase3-visual-report.md`, and `docs/phase3-icon-report.md`. Phase 4 evidence lives in `docs/phase4-device-matrix.md`, `docs/phase4-save-report.md`, and `docs/phase4-canvas-visual-report.md`. Phase 5 dungeon/release notes live in `docs/phase5-dungeon-release.md`; the consumable-food objective is in `docs/phase6-food-economy.md`, the retreat/loot-ledger objective is in `docs/phase6-retreat-ledger.md`, the deployment/base-path objective is in `docs/phase6-deployment.md`, the UX/portability objective is in `docs/phase6-ux-portability.md`, the dungeon-verb/retention objective is in `docs/phase6-content-retention.md`, the combat/training objective is in `docs/phase6-combat-training.md` (including the hex/burn/brace and Combo Drill follow-up), the final milestone/mastery/enrage slices are in `docs/phase6-final-gaps.md`, the first-run, goal-rail and rename work is in `docs/phase7-usability.md`, the Season 1 Warden dossier/challenge and C08 plan are in `docs/phase8-season1.md` and `docs/rebrand/10-c08-season1-plan.md`, and the release audit is in `docs/release-audit.md`.

## P2P safety

Prong links use versioned envelopes, an allowlisted message vocabulary, a 4 KB
payload cap and a token-bucket rate limiter. Incoming connections require an
in-game approval card before the link is accepted; declining or pressing Escape
closes the pending connection.

## Accessibility

Phase 2 hardening covers browser zoom/reflow, a 24px+ target-size floor,
WCAG-checked controller/badge contrast, dialog `role`/`aria-modal` semantics,
focus trapping and restoration, a persistent `#gameStatus` live region for
canvas minigames and battles, digit-key puzzle parity, and reduced-motion gating
for confetti, shake and walk bob. The full audit and remaining manual checks are
in `docs/phase2-accessibility-audit.md`.

## Deployment

The app builds to static files and supports both root and subpath hosting:

```bash
npm run build                       # root
BASE_PATH=/something-in-the-static/ npm run build  # GitHub Pages project site
```

`public/_headers` and `vercel.json` provide CSP and security headers for Netlify
and Vercel. `deploy/nginx.conf` and `deploy/Dockerfile` cover container hosting.
GitHub Pages deploys through `.github/workflows/pages.yml`. Full instructions,
cache policy and hosting caveats are in [`docs/deployment.md`](docs/deployment.md).

The supported web install path is the **installable PWA**. A real Capacitor 8
Android app ships as a [signed APK](https://github.com/cjrutherford/something-in-the-static/releases/latest), with an adaptive floating companion and home-screen widget. The iPhone project includes a WidgetKit extension and requires Xcode. Store-signed builds are pending.
For installation details, see [`docs/native-status.md`](docs/native-status.md).

## CI

`.github/workflows/ci.yml` runs lint, unit tests, build, startup smoke, E2E and
root plus subpath PWA/offline checks on Node 22 for every push and pull request.
`.github/workflows/pages.yml` builds with the correct Pages base path and deploys
the artifact. The [Release workflow](https://github.com/cjrutherford/something-in-the-static/actions/workflows/release.yml) can build a downloadable test bundle on demand. A signed version tag publishes verified files to GitHub Releases. See [release instructions](docs/deployment.md#github-releases).

## Browser support

Modern Chromium, Firefox and Safari. PWA install, Document Picture-in-Picture,
Battery Status API, device motion and notifications degrade gracefully when the
browser does not expose them.

## Save integrity

`.aether` backups include a fast local checksum. It detects accidental
corruption and casual edits, but it is **not** cryptographic and should not be
treated as a security boundary. Imported records are sanitised and clamped
before use.
