# Something in the Static — design review

13 December 2026 · Working tree at c3de4e1 including uncommitted Phase 7, Phase 8 and illustration work

**67/100 for design fit.** The strongest moment is opening Evolve and seeing what yesterday’s care made possible. The weakest is starting a new game. The design promises that something unexpected reached your screen. The player receives a standard egg and a product tour. The most important change is to let the player experience that arrival and recognize the same creature later.

## How I scored it

These are editorial weights for the current playable game. They give the pet, its arrival, its story and its appearance 65 points together. Full credit means a player can experience the intended result. Partial credit covers incomplete or inconsistent delivery. A registry or a passing test alone earns little credit for how something feels. This is neither a completion percentage nor a store readiness assessment.

| Area | Points | Evidence and reason for deductions |
|---|---:|---|
| Care, time and evolution | 17/20 | [Pet](../src/pet.js) shares simulation between active and away time. [Forecast](../src/evolution.js) separates epoch and recipe, includes neglect outcomes and supports multi-month stages. First Light is an intentional exception. Active care adds time without a common daily cap. Prism has one ordinary route at each step, so success offers little room to shape its identity. Long-term balance remains unproven. |
| Arrival and attachment | 6/15 | Naming, away summaries, a safe inbox and weighted scans exist. The normal opening bypasses arrival. Direct selection and imperfect history undermine surprise and variety. |
| Story and discovery | 10/15 | Three equally presented theories, a real Warden discovery and a coherent musical motif. Most companion entries have no individual voice. The glossary is disconnected and the tutorial skips the premise. |
| Creature art and continuity | 8/15 | Warm light, readable eyes on small forms, procedural animation, sheets and six draft masters. Exact sprite duplicates and broken visual continuity weaken recognition. Keeping procedural art is approved. The deduction concerns what players can distinguish. |
| Habitat, interaction and clarity | 6/10 | Six clear actions, recipe cards, visible goals and mobile controls. Side readouts repeat stage and bond information. Several stacked strips crowd the phone while the pet has little physical scenery to interact with. The desktop room reads as a dashboard around an isolated sprite. |
| Exploration and combat | 8/10 | The sigil, guardian, lantern, extraction, fights, rewards and six painted locations give the pet a purpose outside care. In the sampled gateway, a large opaque playfield hides much of the environment. Family hazards and the anomaly registry have no gameplay consumer. |
| Season and content delivery | 8/10 | All six new forms, one Astral instance, one dossier, one challenge and additive records are present. Permanent access is declared. Balance, archive art, activation and rollback proof remain open. |
| Identity, continuity and companion modes | 4/5 | Current title, approved icon direction, spectrum and lineage glyphs, legacy save support, telemetry, desklet and bubble code. The interface still uses Digi-Tamer, DigiEgg and raw element IDs. Native visibility and long-running behavior were not exercised. |

## Which sources count

- [Resolved decisions D1–D6 and launch exclusions](rebrand/03-remaining-work.md#6-decisions-needed), [slice acceptance](rebrand/slice-plan.md), [migration ledger](rebrand/migration-ledger.md), [compatibility matrix](rebrand/compatibility-matrix.md) and [authoring guide](rebrand/06-content-authoring.md) take priority over earlier inventory and progress claims. Frozen Aetheria storage and platform IDs are intentional.
- [Phase 7](phase7-usability.md), [Phase 8](phase8-season1.md), [C08](rebrand/10-c08-season1-plan.md) and [illustration status](rebrand/11-season1-illustration-pass.md) define the latest playable scope. The [v1.2 artwork](rebrand/09-asset-pack-v12-report.md) supersedes earlier icon reports. The 240-form roadmap, additional seasons, a second Season 1 dungeon, bulk art and store packaging carry no missing-feature penalty.
- I used the still-current lifecycle, forecast and dock goals from the [overhaul](superpowers/specs/2026-10-23-digipet-overhaul-design.md) and companion goals from the [widget plan](superpowers/plans/2026-10-24-konfabulator-widget-and-bubble-plan.md). I excluded obsolete branding, old counts, task checklists, archived screenshots and earlier gap lists as proof of current behavior.
- The [world bible](../art-source/something-in-the-static/docs/world-bible-v0.4.md), [writer packet](../art-source/something-in-the-static/docs/writers-v0.4.md), [handoff](../art-source/something-in-the-static/docs/writer-to-artist-handoff.md) and [development packet](../art-source/something-in-the-static/docs/development-agent-v0.4.md) supply creative intent where consistent with later decisions. Their proposed plots and assignments are not approved canon. The [visual template](../art-source/something-in-the-static/docs/visual-production-template.md), [execution packet](../art-source/something-in-the-static/docs/agent-execution-packet.md) and [art addendum](../art-source/something-in-the-static/docs/rebrand-art-delivery-addendum-v1.1.md) guide visual judgment. The legacy brief and exploratory concept board are excluded.

## What happened to the story?

**The central decision survived.** [Lore](../src/lore.js#L7) and the [Signal Codex](../src/main.js#L1258) give three accounts equal space and confirm none. Signal Bloom and Warden Seeding fit emergence and deliberate transmission. Drift Confluence describes travel from elsewhere, leaving out the proposed lost civilization. Preserve that distinction for editorial review. D6 settles equal weight, without settling the exact prose.

**The opening tells another story.** [Startup](../src/main.js#L92) constructs a [Solar egg](../src/pet.js#L151). The [tutorial](../src/ui/tutorial.js#L4) leads with life spans and widget features. System → Sanctuary offers both [Scan the Drift and direct incubation](../src/main.js#L1980). The [picker](../src/main.js#L2270) includes Prism. The scan is genuinely random, but [history](../src/driftfall.js#L152) uses current species in reverse slot order. Once a hatchling evolves, its original egg ID stops counting as seen. Two Astral eggs also receive two initial draw entries. Decide explicitly whether equal odds apply to forms or families.

**Discovery works, then runs thin.** The [glossary](../src/lore.js#L47) has no UI consumer. Only 5 of 119 catalog objects have the field read by the [discovered detail card](../src/ui/codex_view.js#L23). The other 114 show the same sentence. Harmonic Sovereign has a good line in [convergenceDesc](../src/creatures.js#L589), which this card ignores. The egg picker similarly asks for lore where the egg list provides description.

**The Far Harmonics is playable in draft.** [Prism Reach](../src/adventure.js#L77) has six floors and an existing Aether-Wyrm as Warden. [Victory](../src/adventure.js#L365) records the dossier immediately, although the locked copy asks for a return with the sigil. [Extraction](../src/adventure.js#L471) with the guardian down and lantern intact awards [one payout per companion](../src/pet.js#L302) of four shards, two runes and 60 Bond XP. The victory message only mentions stairs and loot. The strongest story payoff is easy to miss. The [draft manifest](../content/seasons/s1-far-harmonics.json) validates references, but the Codex renders Season 1 directly. Changing status alone does not hide its UI. [Family and anomaly data](../src/dungeon_families.js) likewise exist separately from the playable generator.

**Writer rubric, 9/12.** Data fit 1, ambiguity 2, emotional bond 1, usable artifacts 2, distinctive motifs 1, durable access 2. This rates the available text separately from its coverage. The discrepancy over when the dossier unlocks needs correction before editorial acceptance.

## Visual evidence

Fresh Chrome captures with a seeded Baby I, reduced motion and a fixed clock. Desktop room, Care, Evolve and mobile room appear below. The second capture is the first Sunlit Plains room.

![Room and menus on desktop and phone](evidence/design-review/view.jpg)

![Sunlit Plains gateway](evidence/design-review/zone.jpg)

The same six forms run from Prism Shard Egg to Harmonic Sovereign in both rows. The first shows the live renderer, enlarged by integer scaling. The second shows unapproved archive concepts. The violet crystal, musical markings and repeated facial features tie the concepts together. The orange egg, orange baby and block-shaped adult in the game give few of those cues. Decide which traits are authoritative before approving either representation as the reference for the other.

![Runtime Astral sprites](evidence/design-review/strip.png)

![Draft Astral portraits](../art-source/species/season1-astral-128px-strip.png)

I rendered [getSprite](../src/highres_sprites.js#L18) for every catalog ID with its own primary element and compared the pair of canvas PNG data URLs for frames 0 and 1. **112 distinct pairs of frames for 119 forms.** The identical pairs are egg_solar / egg_prism, tidefin / shellic, hydrakith / abysswalker, solleon / solarwyvern, apex_solemperor / apex_phoenix, apex_leviathan / apex_kraken and apex_valkyrie / apex_yggdrasil. This measures exact sprite equality only. It cannot detect merely similar silhouettes or differences in surrounding effects.

## Recommended order

1. **Make the first minute the premise.** Show a signal, let the player notice one waiting egg, respond with warmth and name it. Keep First Light and move device setup into Tools. Verify that a fresh player can explain what arrived and what to do before reading the Codex. Keep returning saves intact.
2. **Prove one recognizable lineage.** Compare the six Prism forms at actual size in the room, widget, dungeon and Codex. Resolve the Solar duplicate first. Agree on recurring face, crystal and sound cues before revising existing art. Reduce duplicate HUD readings and give the pet something in the habitat to react to.
3. **Let care reveal the story.** Give the first hatch, an ordinary return and the first Warden victory distinct observations. Surface the existing dossier unlock immediately. Connect the glossary and existing descriptions. Keep the origin accounts optional and equally uncertain.
4. **Close the season gates before expanding.** Test egg history after evolution and release, playtest Prism difficulty and rewards, verify rollback with earned records, review portraits and integrate approved archive art. Follow the C08 checklist before activation.

## Verification boundaries

116 focused Node tests passed across 19 files. Content validation counted 7 eggs, 7 babies, 20 In-Training, 32 Rookies, 29 Champions and 24 Ascendants. Season validation passed for one manifest. The HUD and canvas regression harnesses passed in an isolated copy of the working tree. I retained unmasked HUD captures for inspection. Baseline agreement establishes consistency only. I did not conduct a multi-month playtest, complete a manual six-floor run, test physical devices, or obtain art or balance approval.
