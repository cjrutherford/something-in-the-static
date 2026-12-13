# Phase 8 — Season 1 Completion

**Executed:** 2026-11-14
**Baseline:** `c3de4e1` + Phase 7 usability pass
**Scope:** close the C04/C07 reward/lore gaps, make the season gate honest, and
deliver the C08 capacity plan.

---

## 1. What was still missing

The Prism Reach instance existed, but the season around it was thin:

| Gap | Effect |
|---|---|
| No persistent Warden record | defeating the Aether-Wyrm left no trace |
| No season lore entry | `far-harmonics` was referenced by the manifest but did not exist |
| No challenge implementation | `harmonic-resonance` was an ID with no rule |
| Validator ignored challenges and lore | a manifest could reference non-existent content and pass |
| No C08 capacity plan | the next batch size and art/QA cadence were undefined |

---

## 2. What shipped

### 2.1 Season records

- New `src/season_records.js`: bounded, sanitised `{ wardens, lore, challenges }`
  maps. Keys must be lower-case IDs and values must be literal `true`.
- `Pet` gains `hasSeasonRecord`, `recordWardenVictory`, `unlockLore` and
  `completeChallenge`.
- `seasonRecords` is additive save data, written by `serializePet`, normalised
  by `sanitizePetRecord`, and harmless to old saves.

### 2.2 Warden dossier

- `src/lore.js` now exports `WARDEN_DOSSIERS`.
- `far-harmonics` is unlocked by defeating the Prism Reach guardian.
- The Signal Codex shows a **WARDEN DOSSIERS // SEASON 1** section with a sealed
  card until the dossier is recovered.

![Sealed dossier](evidence/phase8/01-codex-dossier-locked.png)

![Recovered dossier](evidence/phase8/02-codex-dossier-unlocked.png)

### 2.3 Harmonic Resonance challenge

- `SEASON_CHALLENGES` defines the rule and one-time reward
  (+4 shards, +2 runes, +60 Bond XP).
- Prism Reach carries `seasonChallengeId: 'harmonic-resonance'`.
- The expedition engine tracks `lanternBurnedOut` for the run.
- Extracting with the guardian defeated and the lantern still lit records the
  challenge and adds a **CLEARED** row to the extraction card.
- A burned-out lantern forfeits the challenge for that run; it can be retried.

### 2.4 Six draft illustration masters

- Six editable SVG illustrations with transparent 2048×2048 PNG renders:
  Prism Shard Egg, Glintling, Chimelet, Sonari, Prismarch and Harmonic Sovereign.
- A review contact sheet and a per-form approval checklist are documented in
  [`rebrand/11-season1-illustration-pass.md`](rebrand/11-season1-illustration-pass.md).
- `npm run illustrations:build` rerenders the PNGs; `npm run illustrations:sheet`
  rebuilds the review sheet.
- The design-sheet generator now preserves illustration masters and records
  draft status instead of deleting the species folder.

### 2.5 Honest season validation

- `validateSeasonManifest` now checks `challengeIds` and `loreEntryIds` when the
  caller supplies the registries.
- `scripts/validate-seasons.mjs` passes live challenge, dossier and zone data.
- A manifest that references a missing challenge or dossier now fails CI.

### 2.6 C08 plan

- [`docs/rebrand/10-c08-season1-plan.md`](rebrand/10-c08-season1-plan.md):
  capacity, six-form batches, art throughput, QA gates, localization approach,
  rollback, risks and a Season 1 definition of done. No release dates.

### 2.7 Authoring guide corrections

- Seven eggs, not six.
- ASTRAL now has a live instance.
- Added the challenge/dossier workflow and the `seasonRecords` persistence note.

---

## 3. Verification

| Gate | Result |
|---|---|
| `npm run lint` | pass |
| `node --test tests/*.test.js` | **216 / 216** (7 new season-record tests, 1 new validator test, 4 illustration-master tests) |
| `npm run build` | pass |
| `npm run smoke` | pass |
| `npm run e2e` | 8 / 8, 0 exceptions |
| `npm run save:cycle` | pass |
| `npm run visual` | 4 / 4 |
| `npm run canvas:visual` | 3 / 3 |
| `npm run validate:content` | pass, 119 forms |
| `npm run validate:seasons` | pass, live challenges and dossiers |
| `npm run device:matrix` | 9 viewports, 89/89 |

---

## 4. Season 1 status

The content is playable and the rules are recorded. The manifest stays
`status: draft` until:

- the six draft Astral illustrations in
  [`rebrand/11-season1-illustration-pass.md`](rebrand/11-season1-illustration-pass.md)
  are approved, and
- Prism Reach and the branch stats receive playtest balance sign-off.

Everything else in the Season 1 definition of done is complete.
