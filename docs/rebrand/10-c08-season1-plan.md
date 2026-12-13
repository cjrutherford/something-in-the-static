# C08 — Season 1 Plan and Batch Cadence

**Executed:** 2026-11-14
**Status:** plan complete; Season 1 content is implemented but still `draft`
**Scope:** capacity, batch sizes, art throughput, QA and localization. No dates,
no promised release windows, no invented staffing numbers.

---

## 1. Where Season 1 stands

| Item | State |
|---|---|
| Forms introduced | 6 (`egg_prism`, `glintling`, `chimelet`, `sonari`, `prismarch`, `apex_harmonic`) |
| Dungeon instance | `prism_reach` (ASTRAL, 6 floors, guardian `apex_aetherwyrm`) |
| Warden dossier | `far-harmonics`, unlocked on first guardian defeat |
| Challenge | `harmonic-resonance`, cleared by extracting with the guardian down and the lantern lit |
| Manifest | `content/seasons/s1-far-harmonics.json`, `status: draft`, `postSeasonAccess: permanent` |
| Art | procedural silhouettes; approved illustrations not delivered |
| Balance | deterministic generation verified; playtest sign-off open |

The season is playable end to end. It is not marketed as final because the art
and balance gates are open.

---

## 2. Capacity model

The expansion target is **240 forms** at the stage distribution
`12 / 12 / 42 / 70 / 62 / 42` (Egg → Ascendant). The live catalog is **119**.
Season 1 deliberately spends only **6** of the 121-form gap.

| Batch | Forms | Purpose | Exit gate |
|---|---:|---|---|
| B0 | 1 | design-sheet and pipeline pilot | sheet reviewed, validator green |
| B1 | 6 | Season 1 Astral branch | branch reachable, recipes playable, dossier/challenge live |
| B2 | 6 | next seasonal branch | new instance or reuse with new encounter pool |
| B3+ | 6 per batch | roster growth | C06 checklist + content validator + human art review |

**Batch size stays at six** until the art and QA review pass reliably absorbs
it. A batch is not increased to compensate for lost time; the next batch simply
starts after the gate.

---

## 3. Art throughput

Per form, the minimum is:

1. design sheet (identity, silhouette, palette, spectrum, lineage)
2. procedural silhouette entry
3. approved illustration or an explicit “procedural for now” decision
4. 32×32 sprite sheet + preview export
5. provenance and alt text

Measured in **review passes**, not hours:

| Art unit | Review passes | Notes |
|---|---:|---|
| Design sheet | 1–2 | owner sign-off |
| Silhouette integration | 1 | validator + sprite preview |
| Illustration | 2–3 | draft, correction, final |
| Sheet/export regeneration | 1 | `npm run sheets:build` |

The bottleneck is illustration approval, not generation. A six-form batch is the
largest unit that can be reviewed without touching the full 240-form roster.

---

## 4. Workstreams and cadence

```text
design sheets → content data → evolution edges → instance/encounter placement
      → validator + unit tests → playtest/balance → art approval
      → localization review → manifest status: active
```

Cadence rule: **one batch in flight at a time**, plus at most one batch in art
review. New batches start at a green gate, not at a calendar boundary.

### Season 1 definition of done

- [x] six forms reachable from a live egg
- [x] Prism Reach generated across multiple deterministic seeds
- [x] Warden defeat records a dossier
- [x] Harmonic Resonance challenge records and rewards once
- [x] manifest validates against live species, instances, challenges and lore
- [x] six draft illustrations authored (`docs/rebrand/11-season1-illustration-pass.md`)
- [ ] six draft illustrations reviewed and approved
- [ ] six approved illustrations integrated into the archive/Codex
- [ ] playtest balance sign-off on Prism Reach difficulty and branch stats
- [ ] manifest promoted from `draft` to `active`
- [ ] store/marketing copy and screenshots updated

---

## 5. QA gates

Every batch runs the existing release gates:

- `npm run validate:content` — identity, stage, stats, lineages, graph
- `npm run validate:seasons` — unknown species, instances, Wardens, challenges,
  lore, duplicate introductions, self-dependencies, expiring access
- `npm test` — runtime, metabolism, evolution, dungeon, save round-trips
- `npm run e2e` — boot, First Light, evolution, dungeon, widget, mobile, AX tree
- `npm run save:cycle` — legacy fixture, hostile import, signature
- `npm run device:matrix` — 9 viewports, touch, forced colors, reduced motion
- `npm run visual` / `npm run canvas:visual` — HUD and deterministic canvas scenes
- `npm run pwa:check` — manifest, precache, offline boot

A season cannot be marked `active` if any gate is red, even when the content
itself is finished.

---

## 6. Localization plan

No localization framework ships yet. The plan keeps the door open without
pretending it exists:

- Identifiers stay English lower-snake/lower-kebab (`egg_prism`,
  `far-harmonics`, `harmonic-resonance`) and are never translated.
- New display strings are data-only (manifest titles, notes, dossier copy), not
  concatenated sentences inside renderers.
- Numbers, durations and dates are formatted at the edge; no copy contains a
  hard-coded release date.
- A translation pass is a **post-1.0** workstream. Season 1 does not block on it.
- RTL and long-string checks reuse the existing 320 px / 390 px device matrix
  once a translated build exists.

---

## 7. Rollback and access

- The manifest is versioned and draft-gated; demoting it to `draft` hides no
  already-earned companion or evolution route.
- `postSeasonAccess: permanent` means Prism Reach and the six forms stay
  reachable after the season ends.
- Season records live in the additive `seasonRecords` save field; a rollback
  keeps the records and simply stops surfacing new season UI.
- No save key, salt, species ID or evolution edge moves during a rollback.

---

## 8. Risks

| Risk | Mitigation |
|---|---|
| Illustration approval stalls the batch | ship procedural silhouettes as an explicit decision, never as unapproved final art |
| Prism Reach is too hard or too rewarding | deterministic seeds + playtest before manifest activation |
| Roster target pressures batch size | keep six-form batches; reject bulk generation |
| Season UI feels bolted on | dossiers live in the Signal Codex; challenge reward uses the existing loot card |
| Localization becomes a rewrite | keep copy in data and IDs stable now |
| Store/signing blocks release | web/PWA install is the supported path; native packaging stays separate |
