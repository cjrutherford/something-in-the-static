# Live Rebrand Audit — Aetheria → Something in the Static

**Audit date:** 2026-11-08
**Repository:** `/home/cjrutherford/workspace/agy-digipet`
**HEAD:** `41f9966` (`feat(desktop): package Electron Linux clients and test-installer bundle`)
**Version:** `1.0.0`
**Handoff baseline:** `247aa83` (the handoff pack predates the Electron desktop shell)
**Working tree at audit start:** clean
**Verdict:** **Audit complete. No rebrand code has been applied.** Safe to proceed with display-only migration; platform/schema changes remain blocked on owner approval.

---

## 1. Scope correction: the handoff is behind the live tree

The packet was generated from `247aa83`. The live repository has since gained:

| Added since `247aa83` | Impact on the rebrand |
|---|---|
| `electron/main.cjs` | Adds a new public app name, an `appId`, and a `aetheria://` custom protocol |
| `scripts/build-android.mjs` | New build path, no identity change |
| `scripts/package-release.mjs` | Emits `Aetheria-VPet-*` artifact names |
| `.github/workflows/desktop.yml` | CI artifact name `aetheria-desktop-linux` |
| `build/icon.png` | Desktop icon copied from the existing PWA 512² mark |
| `dist-desktop/` | Generated bundle, git-ignored, not part of the source audit |

The supplied audit helper scans those generated directories, which is why its raw count (430 lines) is higher than the real source count.

---

## 2. Inventory method and result

`scripts/rebrand-inventory.mjs` (new, read-only) walks only **git-tracked** files and classifies every line containing `aetheria` or `aether`. Output: `docs/rebrand/rebrand-inventory.csv` (pre-change baseline, captured at `3f66bf1`) and `docs/rebrand/rebrand-inventory.post-migration.csv` (current tree).

```bash
npm run rebrand:inventory          # regenerate the CSV
node scripts/rebrand-inventory.mjs --summary
```

| Metric | Value |
|---|---:|
| Tracked files | 779 |
| Lines containing aetheria/aether | **346** |
| Unclassified (`unknown`) rows | **0** |
| Rows marked `preserve` | 286 |
| Rows marked `migrate` | 60 |

### Category breakdown

| Category | Rows | Verdict |
|---|---:|---|
| `product-name` | 48 | migrate (public copy, metadata, comments) |
| `save-key` | 35 | **preserve** |
| `build-path` | 31 | **preserve** |
| `save-extension` | 27 | **preserve** |
| `schema-field` | 25 | **preserve** |
| `archive-doc` | 24 | **preserve** (historical record) |
| `plugin-name` | 21 | **preserve** |
| `test-harness` | 16 | **preserve** (not shipped copy) |
| `platform-id` | 15 | **preserve** |
| `species-id` | 15 | **preserve** |
| `cache-identity` | 12 | **preserve** |
| `in-world-term` | 9 | **preserve** |
| `legacy-data-path` | 8 | **preserve** |
| `species-display` | 8 | **preserve** |
| `protocol-scheme` | 7 | **preserve** |
| `notification-channel` | 7 | **preserve** |
| `platform-package-path` | 5 | **preserve** |
| `offline-flag` | 5 | **preserve** |
| `ui-label` | 5 | migrate (content decision) |
| `app-event` | 5 | **preserve** |
| `android-resource` | 4 | **preserve** |
| `companion-default-name` | 4 | **decision required** |
| `message-type` | 3 | **preserve** |
| `dev-metadata` | 3 | migrate (placeholder) |
| `save-salt` | 2 | **preserve** |
| `debug-global` | 1 | **preserve** |
| `widget-bundle-id` | 1 | **preserve** |

> `archive-doc` is intentionally stable: `docs/phase*`, `docs/release-audit.md`, `docs/native-status.md`, `docs/deployment.md` and `docs/superpowers/**` are evidence of what shipped. They should not be rewritten as if the old name never existed.

---

## 3. Baseline evidence (all green before any change)

| Gate | Command | Result |
|---|---|---|
| Release policy | `node scripts/lint.mjs` | ✅ `1 JS / 1 CSS` within budget, 45 files |
| Unit / integration | `node --test tests/*.test.js` | ✅ **142 passed, 0 failed** |
| Startup smoke | `node scripts/smoke.mjs` | ✅ HUD mounted, accessibility contract intact |
| Browser end-to-end | `node scripts/e2e.mjs` | ✅ `failureCount: 0`, `runtimeExceptionCount: 0` |
| World reference | `node scripts/world-reference.mjs` | ✅ regenerates; only the timestamp changes |

`docs/world-reference.md/json` were regenerated and reverted after confirming the only diff was the generation timestamp.

Not re-run in this audit (available, slower): `pwa-check`, `soak`, `visual`, `canvas-visual`, `device-matrix`, `save-cycle`, `release-audit`.

---

## 4. Live game-data inventory

| Fact | Live value |
|---|---|
| Species | **113** |
| Eggs | 6 |
| Stages | Egg 6 · Baby I 6 · In-Training 19 · Rookie 31 · Champion 28 · Ascendant (Mega) 23 |
| Combat elements | **7** — FIRE 18, WATER 19, EARTH 18, CYBER 18, VOID 15, ASTRAL 15, POISON 10 |
| Species with a secondary type | 88 / 113 |
| Secondary distribution | ASTRAL 18, EARTH 16, VOID 16, FIRE 15, CYBER 13, WATER 6, POISON 1, **DRAGON 3** |
| Message keys | `ALL_SPECIES`, `EGGS`, `ELEMENTS` (note: `ALL_SPECIES` is an object keyed by id, not an array) |

### DRAGON finding (resolved)

`secondaryElement: 'DRAGON'` appears on exactly three species:

| id | name | element | secondary |
|---|---|---|---|
| `ignisrex` | Ignis-Rex | FIRE | DRAGON |
| `tideleviathan` | Tide-Leviathan | WATER | DRAGON |
| `mechagora` | Mecha-Gora | CYBER | DRAGON |

`BattleEngine.getTypeAdvantage()` (src/battle.js:81) has a table with **seven** keys and no `DRAGON` key. Both the primary and secondary lookups fall through to `1.0`:

```js
let mult = table[atkElem]?.[defElem1] || 1.0;
if (defElem2) {
  const mult2 = table[atkElem]?.[defElem2] || 1.0;   // DRAGON → 1.0
  mult = mult * mult2;
}
```

**Conclusion:** DRAGON is currently a pure data label with **zero combat effect**, in either direction. Migrating it to `lineages: ['DRAGON']` is behavior-preserving. Adding it to the type table would be a balance change and needs separate approval.

---

## 5. Stable identifiers that must not change

| Surface | Identifier | Where | Effect of changing |
|---|---|---|---|
| Web/PWA install | manifest `id: "./"`, `scope: "./"`, `start_url: "./"` | `public/manifest.json` | New install identity; existing installed PWA is orphaned |
| Service worker | `CACHE_PREFIX = 'aetheria-vpet-'` | `public/sw.js` | Old offline shells abandoned / cache cleanup mismatch |
| localStorage | `AETHERIA_VPET_SAVE`, `AETHERIA_SANCTUARY_PETS`, `AETHERIA_ACTIVE_SLOT`, `AETHERIA_CODEX_UNLOCKED`, `AETHERIA_TAMER_PROFILE`, `AETHERIA_KEYMAP`, `AETHERIA_TUTORIAL_SEEN`, `AETHERIA_SAVE_REVISION`, `AETHERIA_VPET_SAVE_SIG`, `AETHERIA_BOUTIQUE_DATA`, `AETHERIA_TRUSTED_PRONG_PEERS` | `src/storage.js`, `src/boutique.js`, `src/p2p_trust.js` | **Silent total save loss** |
| Save signature | `AETHERIA_SECRET_SALT_2026_NEO` | `src/storage.js:570` | Every existing save fails signature verification |
| Android app | `applicationId com.aetheria.vpet` | `android/app/build.gradle`, `strings.xml` | New app; no upgrade path; bubble/shortcuts orphaned |
| Android package | `com/aetheria/vpet/**` | `android/app/src/main/java` | Must match applicationId |
| Capacitor plugin | `AetheriaBubble` | `src/native_bridge.js` + `AetheriaBubblePlugin.java` | JS↔native bridge breaks |
| Android resources | `ic_stat_aetheria`, `aetheria_companion_bubble`, `aetheria_active_monster_shortcut` | `capacitor.config.json`, `android/` | Notification channel / shortcut identity lost |
| Desktop app id | `com.aetheria.vpet.desktop` | `electron/main.cjs`, `package.json` | Installer identity changes; existing install not upgraded |
| Desktop protocol | `aetheria` / `aetheria://bundle/index.html` | `electron/main.cjs` | Packaged app fails to load; external links break |
| Desktop user data | `app.setName('Aetheria V-Pet Neo')` → `~/.config/Aetheria V-Pet Neo` | `electron/main.cjs` | **Changing the name moves `userData` and appears to wipe desktop saves** |
| Widget | `AetheriaKonfabWidget` | `src/widget.js` | Widget identity changes |
| Save file | `.aether` extension, `Aetheria_Backup_YYYY-MM-DD` filename | `src/storage.js` | Old backups still import; only cosmetic |
| Save schema | `version: '2.0.0'`, `aetherData`, `aetherGems`, `meditateAether` | `src/storage.js`, `src/pet.js` | Migration required |

### The desktop trap (highest-severity rebrand risk)

Electron derives `app.getPath('userData')` from `app.setName()`. Renaming the product from **Aetheria V-Pet Neo** to **Something in the Static** without pinning a path will point the app at a new, empty config directory. Users will believe their progress was deleted.

**Required fix in R05, before any desktop label change:**

```js
// Pin the existing data location; branding must not move user data.
app.setPath('userData', path.join(app.getPath('appData'), 'Aetheria V-Pet Neo'));
```

A migration/import step is then optional, not load-bearing.

---

## 6. Naming conflicts inside the current product

These are *not* the product name and need explicit decisions rather than a find-and-replace:

1. **`Aether` as an in-world resource/skill.** `Aether Gems` (currency), `Aether Blast` / `Aether Pulse` / `Aether Burst` / `Aether Resonance`, `ANCIENT AETHER FORGE`, `AETHER-CAST // LIVE`. The persisted field is `aetherGems`, so the *field* must stay regardless. Whether the *copy* becomes "Signal" is a lore decision.
2. **`Aether-Codex` / `AETHER-CODEX ENCYCLOPEDIA`.** Brand-facing UI label. Candidate: **Signal Codex**. Content decision, not mechanic.
3. **`Eternity Aether-Wyrm` / `apex_aetherwyrm`.** An existing Ascendant species. The handoff forbids renaming established species, so **keep both** and treat "Aether-Wyrm" as a proper noun in the new world.
4. **Default companion name `Aetheria`.** Persisted into saves at `pet.name`. Four review rows (`src/pet.js:64,154`, `src/storage.js:170`, `src/ui/runtime_status.js:218`).

**Recommendation:** leave stored `pet.name` values untouched forever. Change only the *new-save default* in R02, and keep `sanitizeText` fallback stable, so existing companions keep the name their owner gave them. A one-time optional rename prompt can exist later; it must never run silently.

---

## 7. Unresolved risks

| # | Risk | Severity | Mitigation | Owner |
|---|---|---|---|---|
| 1 | Electron `userData` path moves on rename | **Critical** | Pin `app.setPath('userData', …)` before renaming `APP_NAME`; prove with an upgraded install | R05 |
| 2 | Default companion name collision | High | Keep stored values; change new-save default only; add migration test | R02 |
| 3 | PWA install identity drift | High | Never change `manifest.id` / `scope`; never move the manifest; test install→update→offline | R04 |
| 4 | Save signature failure | Critical | Keep salt and keys; add a golden save fixture that must load after rebrand | R07 |
| 5 | `Aether` in-world copy reads as leftover brand | Medium | Decide lore mapping (`Signal`?) in R06; do **not** rename `aetherGems` | R06 |
| 6 | Short label "In the Static" illegible at 16px / bubble crop | Medium | Only adopt after the R03 readability matrix | R03 |
| 7 | Unapproved icon art shipped as final | Medium | Treat bundled icons as exploratory; publish only after R03 sign-off | R03 |
| 8 | Dragon promoted to 8th element by accident | High | Keep 7-key type table; add regression test asserting `ELEMENTS` length 7 | C01 |
| 9 | Archive docs rewritten, losing provenance | Low | Keep `docs/phase*` and reports as-is | — |
| 10 | Release artifacts retain old filenames | Low | Rename at packaging time only; keep `release/` git-ignored | R07 |

---

## 8. Save fixtures and rollback

**Fixtures that exist today**

- `tests/visual-baselines.json` → `fixture` block (deterministic pet used for visual baselines)
- `tests/canvas-baselines.json` → `fixture` block
- `tests/save_cycle.test.js`, `tests/save_conflict.test.js` → save coordination
- `scripts/save-cycle.mjs` → runtime save-cycle harness
- `tests/milestones.test.js` → constructed-save path

**Gap:** there is no checked-in *pre-rebrand export* (`.aether`) proving old→new load. Action before R02:

1. Boot current `41f9966` in the browser.
2. Create a pet, advance it, unlock codex entries, export `Aetheria_Backup_<date>.aether`.
3. Store it as `tests/fixtures/legacy-save-v2.0.0.aether` plus a redacted JSON sidecar.
4. Add `tests/rebrand_compat.test.js` asserting: keys unchanged, salt unchanged, schema version accepted, companion name preserved, sanctuary slots preserved.

**Rollback:** every slice is additive and reversible. The rebrand must land behind one central copy module so reverting the copy module restores the old presentation without touching saves, IDs, or data.

---

## 9. Slice plan

Full detail in [`slice-plan.md`](slice-plan.md). Summary:

| Slice | Deliverable | Status |
|---|---|---|
| R00 | Baseline + world inventory | **done** (this audit) |
| R01 | Impact map + compatibility strategy | **done** (this audit + ledger) |
| R02 | Centralized brand copy/tokens | next, display-only |
| R03 | Brand asset pilot (16–512, 1 species sheet) | after R02 |
| R04 | Web/PWA label migration | after R03 |
| R05 | Desktop/Android label migration (**IDs frozen, userData pinned**) | after R04 |
| R06 | Narrative integration (Static/Drift/Driftfall/Resonance) | after R05 |
| R07 | Acceptance release + rollback proof | last |
| C00 | 113-form graph audit | ready to start |
| C01 | Versioned lineage model (DRAGON as lineage) | blocked on R01 approval |
| C02 | Driftfall fairness prototype | blocked on C01 |
| C03 | Six dungeon families registry | blocked on C01 |
| C04 | Astral vertical slice | blocked on C03 |
| C05 | Season manifests | blocked on C03 |
| C06 | Species asset pipeline | blocked on R03 |
| C07 | First roster batch | blocked on C06 |
| C08 | Season 1 plan | blocked on C05/C07 |

---

## 10. Stop-work conditions

Halt and ask before:

- changing any value in §5;
- changing `pet.name` semantics or the `AETHERIA_*` keys;
- shipping any icon/creature art as final;
- adding an eighth combat element or editing the type table;
- renaming established species, including `Eternity Aether-Wyrm`;
- rewriting archive docs;
- adding species beyond 113 without an approved C06/C07 batch.

---

## 11. Audit sign-off

| Item | State |
|---|---|
| Live code inventoried | ✅ 779 tracked files, 346 relevant lines |
| Every occurrence classified | ✅ 0 `unknown` |
| Baseline gates green | ✅ 142 tests, lint, smoke, e2e |
| DRAGON behavior proven | ✅ no combat multiplier |
| Stable IDs listed | ✅ 14 surfaces |
| Save fixtures | ⚠️ exist for visuals/saves; **legacy export fixture still to capture** |
| Pilot screenshot plan | ✅ defined in `slice-plan.md` R03 |
| Code changed | ❌ none — this is audit only |
