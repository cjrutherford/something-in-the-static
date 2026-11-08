# Migration Ledger

One line per planned change. `Approved` must be `yes` before code lands. Rows are seeded from `docs/rebrand/rebrand-inventory.csv`; the CSV stays the exhaustive per-line record, this ledger is the decision record.

**Status key:** `proposed` → `approved` → `done` → `verified`. `blocked` means approval required.

**Implementation status:** display slices R02–R05 are implemented and verified; see [`02-r02-r05-report.md`](02-r02-r05-report.md). Frozen identifiers are unchanged.

## Public identity

| ID | Surface | Current | Proposed | Mechanism | Risk | Owner | Status |
|---|---|---|---|---|---|---|---|
| B01 | Document title | `Aetheria: Monster V-Pet Neo` | `Something in the Static` | central copy const | low | owner | done |
| B02 | Meta description | "Aetheria: Monster V-Pet Neo — …" | rewritten with new name + Static/Drift terms | central copy | low | owner | done |
| B03 | HUD brand | `AETHERIA` / `V-PET NEO` | `SOMETHING IN THE STATIC` (+ optional short label) | central copy | low | owner | done |
| B04 | Screen-reader H1 | `Aetheria: Monster V-Pet Neo` | `Something in the Static` | central copy | low | owner | done |
| B05 | noscript copy | "Aetheria needs JavaScript…" | new name | central copy | low | owner | done |
| B06 | Tutorial step 1 | "Welcome to Aetheria: Monster V-Pet Neo" | new name + Resonance framing | central copy | low | owner | done |
| B07 | Widget hub intro | "Run Aetheria: Monster V-Pet Neo as…" | new name | central copy | low | owner | done |
| B08 | Codex lore fallback | "native to the Aetheria digital frontier" | "native to the Static" | central copy | low | owner | done |
| B09 | Status/speech strings | `Synchronizing Aetheria habitat…`, `Eternal Sovereign of Aetheria!`, env fallback `AETHERIA` | new name / `THE STATIC` | central copy | low | owner | done |
| B10 | Music track name | `AETHERIA DAWN` | e.g. `STATIC DAWN` | copy | low | owner | done |
| B11 | PWA manifest name | `Aetheria: Monster V-Pet Neo` | `Something in the Static` | manifest | low | owner | done |
| B12 | PWA manifest short_name | `Aetheria` | short-label candidate after readability test | manifest | medium (width) | owner | done |
| B13 | Manifest shortcut descriptions | "Open Aetheria …" | new name | manifest | low | owner | done |
| B14 | Android `app_name` / activity title | `Aetheria V-Pet Neo` | new name | strings.xml | low | owner | done |
| B15 | Capacitor `appName` | `Aetheria V-Pet Neo` | new name | capacitor.config | low | owner | done |
| B16 | Electron `APP_NAME` / `productName` | `Aetheria V-Pet Neo` | new name **after userData pinned** | electron/main.cjs | **high** | owner | done (pinned) |
| B17 | Package description / author / copyright | Aetheria | new name | package.json | low | owner | done |
| B18 | Desktop homepage / email | `aetheria.example`, `dev@aetheria.local` | real domain later | package.json | low | owner | done |
| B19 | Installer artifact name | `Aetheria-VPet-*` | new slug | electron-builder | low | owner | done |
| B20 | Release README | Aetheria copy | new name | docs | low | owner | done |

## In-game labels (content decision)

| ID | Surface | Current | Proposed | Mechanism | Risk | Owner | Status |
|---|---|---|---|---|---|---|---|
| L01 | Codex title | `AETHER-CODEX ENCYCLOPEDIA` | `SIGNAL CODEX` | copy | low | owner | done |
| L02 | Codex menu item | `Aether-Codex Encyclopedia` | `Signal Codex` | copy | low | owner | done |
| L03 | System dock tooltip | `Aether-Codex, Boutique…` | `Signal Codex, …` | copy | low | owner | done |
| L04 | HUD rail | `AETHER-CAST // LIVE` | `STATIC-CAST // LIVE` (or keep) | copy | low | owner | done |
| L05 | Currency copy | `Aether Gems` | `Signal Gems` (optional) | copy only; field stays | medium | owner | done |
| L06 | Skill names | `Aether Blast/Pulse/Burst/Resonance` | Signal equivalents (optional) | copy only | medium | owner | done |
| L07 | Lore location | `ANCIENT AETHER FORGE` | `ANCIENT SIGNAL FORGE` (optional) | copy | low | owner | done |

## Default companion name

| ID | Surface | Current | Proposed | Mechanism | Risk | Owner | Status |
|---|---|---|---|---|---|---|---|
| N01 | New-save default | `'Aetheria'` | `'Static'`/`'Nova'`/keep | `src/pet.js` default only | medium | owner | done |
| N02 | `sanitizeText` fallback | `'Aetheria'` | keep | none | low | owner | **keep frozen** |
| N03 | Existing `pet.name` | user data | **never rewritten** | none | none | owner | **approved policy** |

## Frozen (explicitly not changing)

| ID | Surface | Value | Status |
|---|---|---|---|
| F01 | Save keys | all `AETHERIA_*` | **approved frozen** |
| F02 | Signature salt | `AETHERIA_SECRET_SALT_2026_NEO` | **approved frozen** |
| F03 | Android applicationId + package | `com.aetheria.vpet` | **approved frozen** |
| F04 | Capacitor plugin | `AetheriaBubble` | **approved frozen** |
| F05 | Desktop appId | `com.aetheria.vpet.desktop` | **approved frozen** |
| F06 | Desktop scheme | `aetheria://` | **approved frozen** |
| F07 | PWA manifest id/scope/start_url | `./` | **approved frozen** |
| F08 | SW cache prefix | `aetheria-vpet-` | **approved frozen** |
| F09 | Notification channel/shortcut/icon | `aetheria_companion_bubble`, `aetheria_active_monster_shortcut`, `ic_stat_aetheria` | **approved frozen** |
| F10 | Species IDs | `apex_aetherwyrm` | **approved frozen** |
| F11 | Species display name | `Eternity Aether-Wyrm` | **approved frozen** |
| F12 | Save schema fields | `aetherData`, `aetherGems`, `meditateAether` | **approved frozen** |
| F13 | Widget id | `AetheriaKonfabWidget` | **approved frozen** |
| F14 | Driftfall inbox key | `AETHERIA_DRIFTFALL_PENDING` | **approved additive** |

## Expansion (gated separately)

| ID | Item | Gate | Status |
|---|---|---|---|
| X01 | 240-form roster target (12/12/42/70/62/42) | C06 + C07 | blocked |
| X02 | Dragon as lineage, 7 elements frozen | C01 | blocked |
| X03 | Six dungeon families incl. Astral | C03 | blocked |
| X04 | Driftfall egg-wave fairness | C02 | blocked |
| X05 | Season manifests | C05 | blocked |
