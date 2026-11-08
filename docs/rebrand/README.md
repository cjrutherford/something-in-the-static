# Rebrand Workspace — Aetheria → Something in the Static

Audit and execution record for the product rebrand. **No rebrand code has been applied yet.** This directory is the approval surface.

| Document | Purpose |
|---|---|
| [`00-live-audit.md`](00-live-audit.md) | Live repository audit: inventory, baseline evidence, DRAGON finding, risks, save fixtures |
| [`compatibility-matrix.md`](compatibility-matrix.md) | Every frozen identifier and the proof required to touch it |
| [`migration-ledger.md`](migration-ledger.md) | Decision record for each planned copy change |
| [`slice-plan.md`](slice-plan.md) | R00–R07 and C00–C08 slices, gates, screenshot plan |
| [`rebrand-inventory.csv`](rebrand-inventory.csv) | Exhaustive per-line classification (346 rows, 0 unknown) |

## Regenerate the inventory

```bash
npm run rebrand:inventory        # writes rebrand-inventory.csv
node scripts/rebrand-inventory.mjs --summary
node scripts/rebrand-inventory.mjs --stdout
```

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
| R02 central brand copy | ⏸ awaiting ledger approval |
| R03 asset pilot | ⏸ |
| R04 web/PWA | ⏸ |
| R05 desktop/Android | ⏸ blocked on Electron `userData` pin |
| R06 narrative | ⏸ |
| R07 acceptance | ⏸ |
| C00–C08 | ⏸ separate content track |

## Next action

1. Owner reviews `migration-ledger.md` and marks rows `approved`.
2. Capture `tests/fixtures/legacy-save-v2.0.0.aether` from the current build (see audit §8).
3. Start R02 as display-only, behind `src/brand.js`.
