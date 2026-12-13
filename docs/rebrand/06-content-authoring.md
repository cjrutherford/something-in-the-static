# Content Authoring Guide

How to add a form, a dungeon instance, or a season without breaking saves, balance or the visual pipeline.

## Rules that never change in a content PR

- No save key, salt, schema field, platform id, protocol or species id may move.
- Existing silhouettes are not replaced without an approved design sheet.
- DRAGON stays a lineage. Bio-Hazard stays a POISON display label plus an anomaly overlay.
- No bulk generation of designs or images. Batches are small and reviewed.
- No mandatory evolution route expires.

## Adding a form

1. **Decide identity.** `id` is lower_snake_case and permanent. `name` must be unique and ≤ 40 characters.
2. **Pick stage and spectrum.** Stage must match `stageLevel` (Egg 0, Baby I 1, In-Training 2, Rookie 3, Champion 4, Ascendant 5). Combat spectrum must be one of the seven; `secondaryElement` is optional.
3. **Assign lineages.** At minimum the primary lineage for the element (`FIRE→BEAST`, `WATER→AQUATIC`, `EARTH→VERDANT`, `CYBER→CONSTRUCT`, `VOID→SPECTER`, `ASTRAL→CELESTIAL`, `POISON→ABERRANT`).
4. **Stats and moves.** Positive finite stats; every hatched form needs `ability` and `specialMove`. Eggs do not.
5. **Evolution edges.** Every target must exist and advance the stage. Only Ascendants may be terminal. No cycles.
6. **Reachability.** The new form must be reachable from at least one of the seven eggs.
7. **Sheet and art.** Run `npm run sheets:build`; the generated sheet records the procedural silhouette and the review checklist. An approved illustration is a separate step.
8. **Validate.**
   ```bash
   npm run validate:content
   npm test
   ```

## Adding a dungeon instance

1. Pick one of the six families in `src/dungeon_families.js`. Every family currently has a live instance; `ASTRAL` is `prism_reach`.
2. Create the instance data: id, name, family, difficulty, floor count, encounter pool, guardian, sigil logic, reward weights, lore reference, and optional `seasonChallengeId`.
3. Keep the 12 existing room categories. Vary palette, set dressing and narrative, not generator rules.
4. Confirm: sigil reachable, Warden unlockable, extraction possible, deterministic-seed balance.
5. If the instance is seasonal, add it to a season manifest.

## Adding a season

1. Start from `emptySeasonManifest` in `src/seasons.js`.
2. Fill `introducedSpeciesIds`, `dungeonInstanceIds`, `wardenIds`, `challengeIds`, `loreEntryIds`.
3. Choose `postSeasonAccess`:
   - `permanent` — always reachable.
   - `equivalent-route` — may rotate, but the same resources and evolution targets stay reachable.
4. Run the validator; unknown ids, duplicate introductions, self-dependencies and expiring access all fail.
5. Never remove a route that a live companion needs to evolve.

## Adding a season challenge or Warden dossier

1. Add the challenge to `SEASON_CHALLENGES` in `src/seasons.js` with a
   `seasonId`, a description and a one-time reward.
2. Add the dossier to `WARDEN_DOSSIERS` in `src/lore.js`; point it at the live
   `zoneId` and guardian `wardenId`.
3. Attach the challenge to the zone with `seasonChallengeId`.
4. The expedition engine records the Warden on a guardian win, unlocks the
   dossier, and completes the challenge on extraction while the lantern is lit.
5. Run `npm run validate:seasons` and `npm test`. Unknown challenge or lore ids
   must fail the gate.

Season progress is stored in the additive `seasonRecords` save field
(`wardens`, `lore`, `challenges`) and is sanitised by `src/season_records.js`.

## Adding lore

- Egg-origin accounts remain three, equal, and unresolved.
- New species lore must be authored, not generated in bulk. Mark it pending if it is not ready.
- Keep writer copy data-only; it must not execute rules.

## Batch checklist

- [ ] IDs and names unique
- [ ] Stage/level agree
- [ ] Lineages include the primary tag
- [ ] Evolution targets exist and advance stage
- [ ] Reachable from an egg
- [ ] `npm run validate:content` passes
- [ ] `npm test` passes
- [ ] Design sheet generated and reviewed
- [ ] Art provenance recorded
- [ ] No frozen identifier changed
