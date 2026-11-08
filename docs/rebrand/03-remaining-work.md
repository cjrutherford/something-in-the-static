# Remaining Feature and Art Work

**Status date:** 2026-11-08
**Baseline:** `3380626` — display rebrand shipped, 113 forms frozen, C00 graph audit clean.
**Purpose:** a single view of what is still missing, what blocks it, and what is safe to defer past launch.

---

## 1. Where we are

| Area | State |
|---|---|
| Product name and display copy | ✅ migrated to Something in the Static |
| Web / PWA / desktop / Android labels | ✅ shipped, identifiers frozen |
| Save compatibility | ✅ keys, salt, schema and companion names unchanged |
| Evolution graph | ✅ 113/113 reachable, 0 cycles, 0 orphans |
| Brand / spectrum / lineage glyphs | ⚠️ supplied, validated, **not approved or integrated** |
| Per-creature art | ⚠️ procedural only; one example sprite in the pack |
| Lineage model | ❌ not implemented |
| Driftfall egg arrival | ❌ not implemented |
| Six dungeon families | ❌ five element zones only; no Astral family |
| Seasons | ❌ not implemented |
| Lore (three egg explanations) | ❌ not written into the app |
| Launch acceptance fixtures | ❌ no checked-in legacy save |

---

## 2. Art workstream

### 2.1 What the supplied pack actually contains

Validated with `asset-production-pack/scripts/validate_assets.py`: **PASS**.

| Asset set | Count | Formats | State |
|---|---:|---|---|
| Brand marks | 3 | color/dark/light SVG + PNG 16–512 | exploratory masters |
| Signal Spectrum glyphs | 7 | color/dark/light SVG + PNG 16–512 | complete, unapproved |
| Lineage pictograms | 8 | color/dark/light SVG + PNG 16–512 | complete, unused |
| Raster exports | 144 | 18 names × 8 sizes | validated dimensions |
| Sprite example | 1 | 32×32 sheet + 256 preview + JSON metadata | reference only |
| Concept board | 1 | 2.2 MB PNG | exploratory |

Brand marks: `driftfall`, `living-pulse`, `sanctuary-window`.
Spectra: `ignis`, `terra`, `abyssal`, `volt`, `void`, `astral`, `biohazard`.
Lineages: `beast`, `construct`, `verdant`, `aquatic`, `specter`, `aberrant`, `celestial`, `dragon`.

**Important:** the seven pack spectra map one-to-one onto the seven combat elements — `ignis`=FIRE, `terra`=EARTH, `abyssal`=WATER, `volt`=CYBER, `void`=VOID, `astral`=ASTRAL, `biohazard`=POISON. Bio-Hazard also exists as a cross-family *dungeon anomaly*; that is a separate overlay badge, not an eighth element.

### 2.2 What the app ships today

| Surface | Current asset | Gap |
|---|---|---|
| Favicon | `public/favicon.svg` only | no 16/24/32/48 PNG set |
| PWA icons | `pwa-192`, `pwa-512`, `pwa-maskable-512` | still the old generated mark |
| Android | `ic_stat_aetheria` notification icon | no adaptive foreground/background |
| Desktop | `build/icon.png` copied from the old PWA 512 | no tray/window variants |
| Creature art | procedural `src/highres_sprites.js` | no per-species masters |
| Element glyphs | emoji (🔥💧🌿⚡🌑✨☣️) | no Signal Spectrum glyphs |
| Lineage glyphs | none | unused set |
| Codex/status art | text + procedural thumbnails | could use lineage/spectra marks |

### 2.3 Art tasks

| ID | Task | Depends on | Size |
|---|---|---|---|
| A01 | Approve or redraw brand masters (long title, Driftfall, Living Pulse, Sanctuary Window) | owner sign-off | M |
| A02 | Export favicon 16/24/32/48 + apple-touch | A01 | S |
| A03 | Export PWA 192/512 + maskable with safe area | A01 | S |
| A04 | Android adaptive foreground/background + `ic_stat_aetheria` at the same resource name | A01, A03 | S |
| A05 | Desktop window/taskbar/tray icon from approved master | A01 | S |
| A06 | Wire 7 spectra glyphs into element badges and status views | A01 | M |
| A07 | Wire 8 lineage glyphs into codex/status, Dragon as lineage | C01 | M |
| A08 | Readability matrix: long title vs short label at 16px, bubble crop, taskbar, install sheet | A02–A05 | S |
| A09 | Per-species design sheet template + one pilot sheet using an existing silhouette | A01 | M |
| A10 | Map spectra glyphs to elements (`biohazard` → POISON); design the Bio-Hazard anomaly overlay badge separately | product | S |

**Do not** regenerate the 113 existing silhouettes unless A09 is approved. The pack explicitly forbids retroactive creature replacement.

### 2.4 Art acceptance

- `validate_assets.py` passes on the reviewed copy.
- Every exported size matches the manifest-required dimension.
- Dark/light contrast recorded; monochrome legibility checked at 16px.
- Alt text and provenance attached to every asset.
- Old resource names preserved (`ic_stat_aetheria`, PWA filenames) so nothing breaks.
- A 12-frame screenshot set captured (see `slice-plan.md` R03).

---

## 3. Feature workstream

### 3.1 C01 — Versioned lineage model

**Current:** species have `element` + optional `secondaryElement`. `DRAGON` is a secondary value on three forms and has no combat effect. `lineageHistory` exists only as a per-pet evolution trail.

**Target:** add `lineages: []` metadata to every species. Combat stays seven spectra. Dragon and the other seven pictograms become descriptive tags.

**Work**
- Add `lineages` to the species schema; backfill all 113.
- Map `secondaryElement: 'DRAGON'` → `lineages: ['DRAGON']` on `ignisrex`, `tideleviathan`, `mechagora`.
- Leave `secondaryElement` untouched if any UI reads it; document the dual field.
- Add a content-version constant separate from the save schema version.
- Regression: `ELEMENTS.length === 7`, no DRAGON in the type table, stat parity.

**Risk:** low. No persisted field changes. **Size:** S–M.

### 3.2 C02 — Driftfall egg arrival

**Current:** egg is chosen at reset/new game; no arrival queue.

**Target**
- Weighted arrival across six spectra with a recent-family penalty and unseen boost.
- Bounded probabilities; no deterministic alternation.
- New eggs land in a **pending arrivals** inbox; no care/epoch progression until accepted.
- Slot capacity and notification settings designed explicitly.
- Seeded simulation tests for diversity, repeat streaks, manipulation resistance.

**Risk:** medium — touches pet creation, storage slots and notifications. **Size:** M.

### 3.3 C03 — Six dungeon families

**Current:** 5 zones (`sunlit_plains`, `ember_ridge`, `abyssal_reef`, `cyber_grid`, `void_nexus`), 12 room types, generated floors, 9 arena challengers.

**Target**
- Family registry: TERRA, IGNIS, ABYSSAL, VOLT, VOID, ASTRAL.
- Existing five map onto the first five with behavior parity.
- Astral family + instance schema.
- Bio-Hazard as a composable anomaly overlay, not a seventh generator.
- Reuse the 12 room categories; vary palette, set dressing and narrative data.

**Risk:** medium — dungeon generation and rewards are balance-sensitive. **Size:** M.

### 3.4 C04 — Astral vertical slice

**Target:** one complete Astral instance — reachable sigil, Warden unlock, extraction, reward/lore, accessibility, deterministic-seed balance.

**Depends on:** C03. **Size:** L.

### 3.5 C05 — Season manifests and challenge rules

**Target**
- Versioned manifests listing introduced forms, instances, Wardens and discoveries.
- `introducedInSeason` metadata.
- Post-season access: old instances remain reachable or an equivalent route exists.
- No mandatory evolution path expires; earlier companions unaffected.
- Rollback path for a bad season.

**Depends on:** C01, C03. **Size:** M.

### 3.6 C06 — Species asset/content pipeline

**Target**
- Per-species authoring record: stable id, name, stage, spectra, lineages, stats, ability, special, evolution edges, appearance sheet, sprite set, lore, provenance.
- Validation: graph reachability, duplicate ids, missing art, stat bounds, name/IP review.
- Batch checklist so a roster batch can be reviewed without touching 240 designs at once.

**Depends on:** C01, A09. **Size:** M.

### 3.7 C07 — First roster batch

**Target:** a small, complete batch (suggest 6–12 forms) that is playable end to end: design sheet → sprite → data → evolution edges → lore → tests.

**Depends on:** C06, C04 for placement. **Size:** L (art-bound).

### 3.8 C08 — Season 1 plan

**Target:** capacity estimate, batch sizes, art throughput, QA and localization plan. No invented dates.

**Depends on:** C05, C07. **Size:** S.

### 3.9 Remaining rebrand slices

| ID | Work | Why it is still open |
|---|---|---|
| R06 | Lore integration: The Static, The Drift, Driftfall, Resonance, Warden, Sanctuary; three competing egg explanations | Needs writer sign-off and placement design |
| R07 | Acceptance: checked-in legacy `.aether` fixture, upgrade matrix, rollback rehearsal | Needs a captured save and device runs |

**R07 is the only remaining slice that blocks a confident public launch.** R06 can ship incrementally after launch if the core loop is unchanged.

---

## 4. Dependency graph

```text
A01 brand approval
 ├─ A02 favicon ─ A03 PWA ─ A04 Android ─ A05 desktop ─ A08 readability
 ├─ A06 spectra glyphs
 └─ A09 design sheet template ─┐
                               │
C01 lineage model ── A07 lineage glyphs
 ├─ C02 Driftfall
 └─ C03 dungeon families
     ├─ C04 Astral slice
     └─ C05 seasons ── C08 season plan
C06 pipeline ── C07 first roster batch ── C08

R06 lore (independent)
R07 save fixture + upgrade proof (independent, launch-blocking)
```

---

## 5. Recommended sequence

### Milestone A — launch-safe, no new content
1. R07 legacy save fixture + upgrade/rollback proof.
2. A01–A05 approved icons and exports, A08 readability matrix.
3. R06 minimal lore pass if copy is ready.

**Outcome:** a marketable, save-safe 1.0 relaunch with the same 113 forms.

### Milestone B — foundations
1. C01 lineage model (metadata only).
2. A06/A07 glyph integration.
3. C03 family registry with the existing five at parity.
4. C06 authoring pipeline.

**Outcome:** content can be added safely; existing gameplay unchanged.

### Milestone C — first new content
1. C02 Driftfall arrival.
2. C04 Astral vertical slice.
3. C07 first roster batch.

**Outcome:** a visible Season 1 feature set without a 240-form bulk push.

### Milestone D — seasonal scale
1. C05 manifests and challenge rules.
2. C08 Season 1 plan and batch cadence.

---

## 6. Decisions needed

| # | Decision | Blocks | Recommendation |
|---|---|---|---|
| D1 | Approve the exploratory brand masters, or commission replacements | A01–A09 | Approve for launch, iterate later |
| D2 | Keep procedural creature art for all 113, or start design sheets | A09, C06 | Keep existing silhouettes; sheet only new forms |
| D3 | Confirm the eight lineage names | C01 | Use the pack's eight, Dragon included |
| D4 | Bio-Hazard naming: keep `POISON` as the internal id, show Bio-Hazard as its label; anomaly overlay uses a badge | A06, C03 | Keep the current dual usage, documented |
| D5 | First batch size | C07 | 6–12 forms, art-bound |
| D6 | Egg-origin lore: which of the three explanations is foregrounded | R06 | Keep all three ambiguous; foreground one per season |

---

## 7. Explicitly out of scope for launch

- 240-form roster and 127 new designs.
- Bulk sprite generation.
- Seasonal expiry of pets or mandatory routes.
- Store signing, iOS, Windows/macOS desktop.
- Renaming established species or the `Apex Aether-Wyrm` line.
- Any change to save keys, salt, platform IDs or the `aetheria://` scheme.

---

## 8. Current gap summary

| Domain | Have | Need | Gap |
|---|---:|---:|---:|
| Forms | 113 | 240 | **127** |
| Eggs | 6 | 12 | **6** |
| Dungeon families | 5 element zones | 6 families | **Astral + registry** |
| Seasons | 0 | 3 planned | **manifests + rules** |
| Lineage tags | 0 | 113 tagged | **metadata pass** |
| Brand icon sets | old marks | approved 16–512 set | **export + approval** |
| Spectra glyphs | emoji | 7 approved glyphs | **integration** |
| Lineage glyphs | none | 8 glyphs | **integration** |
| Species design sheets | 0 | 1 per new form | **pipeline** |
| Legacy save fixture | none | 1 checked-in | **capture** |
