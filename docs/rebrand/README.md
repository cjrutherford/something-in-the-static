# Rebrand Workspace — Aetheria → Something in the Static

Audit and execution record for the product rebrand. The display migration, save
acceptance, glyph wiring, Season 1 content slice and usability pass are shipped;
the remaining gates are art approval, balance sign-off and store packaging. This
directory is the approval surface.

| Document | Purpose |
|---|---|
| [`00-live-audit.md`](00-live-audit.md) | Live repository audit: inventory, baseline evidence, DRAGON finding, risks, save fixtures |
| [`compatibility-matrix.md`](compatibility-matrix.md) | Every frozen identifier and the proof required to touch it |
| [`migration-ledger.md`](migration-ledger.md) | Decision record for each planned copy change |
| [`slice-plan.md`](slice-plan.md) | R00–R07 and C00–C08 slices, gates, screenshot plan |
| [`rebrand-inventory.csv`](rebrand-inventory.csv) | Pre-change baseline, 346 rows captured at `3f66bf1` (0 unknown) |
| [`rebrand-inventory.post-migration.csv`](rebrand-inventory.post-migration.csv) | Current tree, 279 rows, all `preserve` (0 unknown) |
| [`content-graph-audit.md`](content-graph-audit.md) | C00 graph audit: reachability, cycles, orphans, roster gaps |
| [`02-r02-r05-report.md`](02-r02-r05-report.md) | Implemented display rebrand and package verification |
| [`03-remaining-work.md`](03-remaining-work.md) | Art inventory, C01–C08 feature gaps, dependencies and sequencing |
| [`04-r06-r07-c01-art-report.md`](04-r06-r07-c01-art-report.md) | Lore, save acceptance, lineages, icons and 113 design sheets |
| [`05-a06-c02-c06-report.md`](05-a06-c02-c06-report.md) | Glyph wiring, Driftfall engine, dungeon families, seasons, validator |
| [`07-c02-c04-c07-report.md`](07-c02-c04-c07-report.md) | Driftfall persistence, Prism Reach, six-form branch, Season 1 manifest |
| [`08-mobile-and-icon-report.md`](08-mobile-and-icon-report.md) | Touch dungeon controls and mobile layout |
| [`09-asset-pack-v12-report.md`](09-asset-pack-v12-report.md) | Approved v1.2 icon, six zone backgrounds and OG image |
| [`10-c08-season1-plan.md`](10-c08-season1-plan.md) | Season 1 capacity, batch cadence, art/QA/localization plan |
| [`11-season1-illustration-pass.md`](11-season1-illustration-pass.md) | Six draft Astral illustration masters, review flow and limitations |
| [`06-content-authoring.md`](06-content-authoring.md) | How to add forms, instances and seasons without breaking invariants |

## Regenerate the inventory

```bash
npm run rebrand:inventory                                   # current tree -> rebrand-inventory.csv
node scripts/rebrand-inventory.mjs --out=docs/rebrand/rebrand-inventory.post-migration.csv
node scripts/rebrand-inventory.mjs --summary
node scripts/rebrand-inventory.mjs --stdout
```

The scanner skips `docs/rebrand/` so the audit never measures its own prose.

The scanner reads only `git ls-files`, so generated bundles (`dist-desktop/`, `android/app/src/main/assets/public/`, `release/`) never pollute the audit.

## Category meanings

- **`preserve` (green)** — frozen identity, persistence, schema, species, or archive. Never renamed.
- **`migrate` (amber)** — public copy, display metadata, or a content decision. Requires a ledger row.
- **`unknown`** — must be zero before R02. It is zero today.

## Product naming

- **Canonical:** Something in the Static
- **Short label:** `In the Static` — candidate only, pending the R03 readability matrix
- **World terms:** The Static, The Drift, Driftfall (provisional), Signal Spectra, Resonance, Warden, Sanctuary
- **Not changed:** species IDs/names, `Aether` as an established in-world resource until R06 decides, all platform and save identifiers

## Current status

| Slice | State |
|---|---|
| R00 baseline | ✅ complete |
| R01 impact map | ✅ complete |
| R02 central brand copy | ✅ done |
| R03 asset pilot | ⏸ pending art sign-off |
| R04 web/PWA | ✅ done |
| R05 desktop/Android | ✅ done, `userData` pinned |
| R06 narrative | ✅ done |
| R07 acceptance | ✅ done |
| C00 graph audit | ✅ done |
| C01 lineage model | ✅ done |
| C02 Driftfall | ✅ engine + persistence + inbox UI |
| C03 family registry | ✅ six families, all mapped |
| C05 season manifests | ✅ schema + validator done |
| C06 content validator | ✅ done |
| C04 Astral slice | ✅ Prism Reach, dossier and challenge live |
| C07 first batch | ✅ six-form Astral branch |
| C08 season plan | ✅ capacity, art, QA and localization plan |

## Next action

1. Review the six draft Astral masters in [`11-season1-illustration-pass.md`](11-season1-illustration-pass.md) and mark each one approved or request changes.
2. Read [`10-c08-season1-plan.md`](10-c08-season1-plan.md) for the batch cadence
   and Season 1 definition of done.
3. Run the Prism Reach balance pass while art review is in flight.
4. Promote `s1-far-harmonics` from `draft` to `active` only when every gate in
   the plan is green.
