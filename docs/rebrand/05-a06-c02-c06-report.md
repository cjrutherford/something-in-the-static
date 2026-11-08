# A06/A07, C02, C03, C05, C06 Report

**Executed:** 2026-11-08
**Scope:** glyph wiring, Driftfall fairness engine, dungeon family registry, season manifests, content validator
**Verdict:** all non-creative foundations are in place; the remaining work needs content decisions or new save keys.

---

## A06/A07 — glyph wiring

- `ELEMENTS` now carries a `glyph` slug for each of the seven spectra.
- `src/ui/glyphs.js` resolves spectrum and lineage SVG paths through Vite `BASE_URL`, so subpath deploys work.
- Wired into:
  - Status hero: spectrum sigil + lineage chips.
  - Codex cards: spectrum sigil beside stage/spectrum.
  - Codex detail: spectrum sigil and a lineage strip.
  - Evolution web: target spectrum sigil.
- Verified in-browser: `/glyphs/spectra/ignis.svg` and `/glyphs/lineages/beast.svg` load with zero broken images.
- Canvas HUD still renders element text; sprite/canvas glyphs are a later pass (SVG rasterisation in canvas is not worth the complexity yet).

## C02 — Driftfall fairness engine

`src/driftfall.js` is pure logic, no persistence:

- Every eligible egg keeps a nonzero weight (`floor = 0.05`).
- Unseen eggs get a bounded boost (`1.8`).
- Repeated eggs and repeated families take a decaying penalty (`0.35`, decay `0.75`, memory 6).
- Deterministic `mulberry32` seed replay for tests.
- Pending arrival lifecycle: `pending → accepted`, with an explicit `sanctuary-full` refusal.
- 400-arrival simulation: all six eggs appear, longest repeat ≤ 5, no egg starved.

**Not wired:** persistence would add a new save key. That is a schema change and needs an explicit approval, so the engine stops here.

## C03 — dungeon family registry

`src/dungeon_families.js`:

- Six families: `TERRA`, `IGNIS`, `ABYSSAL`, `VOLT`, `VOID`, `ASTRAL`.
- Existing five zones map one-to-one; behavior is unchanged.
- `ASTRAL` is registered but has no instance (`familiesWithoutInstances` reports it).
- `BIOHAZARD` is an anomaly overlay available in all six families, not a family and not an eighth element.

## C05 — season manifests

`src/seasons.js`:

- Schema version 1 with `id`, `title`, `status`, introduced species/instances/Wardens/challenges/lore, dependencies and `postSeasonAccess`.
- `postSeasonAccess` allows only `permanent` or `equivalent-route`. There is deliberately no expiring mode.
- Set-level validation rejects duplicate introductions and unknown species.
- Self-dependency is rejected.

## C06 — content validation gate

`npm run validate:content` checks:

- id shape and uniqueness, display-name uniqueness
- stage/`stageLevel` agreement
- evolution targets exist and advance stage
- terminal forms are Ascendant only
- seven valid spectra; DRAGON never a combat element
- lineage tags valid and include the element's primary lineage
- stat bounds, ability, special-move presence

Current catalog passes with 113 forms.

---

## Verification

| Gate | Result |
|---|---|
| `node --test tests/*.test.js` | **186 / 186** |
| `node scripts/lint.mjs` | pass (51 source files, CSS within budget) |
| `node scripts/e2e.mjs` | 0 failures, 0 exceptions |
| `node scripts/save-cycle.mjs` | pass, legacy fixture restored |
| `node scripts/visual.mjs` | pass |
| `node scripts/canvas-visual.mjs` | pass |
| `node scripts/device-matrix.mjs` | 9/9 viewports, 89/89 checks |
| `node scripts/pwa-check.mjs` | pass |
| `BASE_PATH=/aetheria-test/` PWA | pass |
| `node scripts/validate-content.mjs` | pass |
| `node scripts/content-graph-audit.mjs` | 113/113 reachable, 0 problems |
| Android emulator | APK installed, launched, and `install -r` over the prior build kept `app_webview` storage |

---

## What still needs a decision

1. **Driftfall persistence:** a new `DRIFTFALL_PENDING` save key plus inbox UI. Additive and safe, but it is a schema change.
2. **Astral instance:** name, Warden, room pool, rewards and lore for the first ASTRAL dungeon.
3. **Season 1 manifest:** real species/instance IDs and whether `postSeasonAccess` is `permanent` or `equivalent-route` per instance.
4. **Six new forms:** names, spectra, lineages, stats, evolution edges and lore before art.
5. **Canvas glyphs:** whether element sigils should replace text inside the canvas HUD.
