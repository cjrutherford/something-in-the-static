# Companion design follow-up

13 December 2026 · [Original design audit](design-review-2026-12-13.md)

## 1. Meeting the companion

![The first encounter](evidence/companion/arrival.png)

A new sanctuary receives one surprise egg. The first card offers warmth or rest. Warming the shell leads to naming, and First Light remains optional. The full feature guide is available from System. The first egg is already in the sanctuary, so incubation starts on arrival. Subsequent scans put eggs in a safe inbox until claimed.

The six families start with equal weight. The two Astral shells split that weight equally before the unseen bonus and recency adjustment. The local Driftfall record remembers the last 32 claimed shells, including confirmed replacements. The most recent six influence repeat penalties. An old save starts with no recorded history because current species cannot reliably establish ancestry. Existing companions retain their identities. This device-local history is separate from the companion backup.

## 2. Recognizing the Prism family

![Prism Shard Egg through Harmonic Sovereign in both frames](evidence/companion/prism-sprites.png)

![Draft portrait studies for review](../art-source/species/season1-astral-128px-strip.png)

Both rows of pixel sprites use the same 32×32 renderer as the game. The crystal, gold chest markings and violet palette repeat through the family. The egg pulses, the smaller forms bob and the adults blink. Six additional legacy forms gained identifying details. A Chrome comparison of PNG data for both frames, using each form’s own element, returned 119 distinct pairs for 119 forms. This establishes pixel differences, not guaranteed recognition at a glance.

The portrait studies are still drafts. For owner review, compare the egg’s central crystal, Glintling’s face, Chimelet’s markings, Sonari’s ears, Prismarch’s staff and the Sovereign’s crown at small size. The big remaining visual differences are the shortened ears and simplified mantle and orbiting crystals. Record real approval in the [art registry](../art-source/illustrations.json) with status approved and the approval date. The next build embeds only approved 64px previews for discovered detail cards. The 2048px masters and draft thumbnails stay out of the application.

## 3. The sanctuary window

![Desktop room](../tests/visual-baseline/desktop-room.png)

[Phone room](../tests/visual-baseline/mobile-room.png) · [Sunlit Plains](../tests/canvas-baseline/desktop-expedition.png)

The view follows the companion’s spectrum unless the player equips another landscape. The lamp responds to touch and the room dims for sleep. Tools → Habitat Readings restores the optional desktop panels. In expeditions, the scenery shows through a translucent floor tinted by the dungeon family.

## 4. Care and discovery

The Signal Codex includes the field guide and three equally unconfirmed accounts. The third now explicitly mentions a vanished civilization. Every discovered form has its own text, combining existing lore, egg descriptions, Ascendant descriptions and new field notes. Undiscovered entries keep their text hidden. Hatching, returning after ten minutes, praise and the first Prism guardian victory have contextual responses. The dossier unlocks on victory. Harmonic Resonance requires extraction after a guardian victory without losing the light at any point, including traps.

## 5. Prism Reach and release status

Run `npm run balance:prism` to reproduce the design check. The original distance calculation put a locked guardian in the only path to the sigil in nine of 500 seeded runs. The new generator places the guardian at the greatest walking distance from spawn. A shortest path to any other room must therefore avoid the guardian. This fix applies to all zones. Only Prism Reach scales its Warden by floor.

The revised sample covered 3,000 floors with zero blocked sigils. Shortest routes took at most ten moves against twelve fuel. The route check solves shrine puzzles, skips optional rooms and assumes victory after a loss to continue checking later maps. **279 of 500** Harmonic Sovereign runs cleared all six floors without assuming any victory. For individual fights, the simulation uses catalog stats, full health, no bonus multiplier, Guard against heavy attacks, Special when available and Attack otherwise.

| Base form | First guardian wins out of 500 | Final guardian wins out of 500 |
|---|---:|---:|
| Sonari | 0 | 0 |
| Prismarch | 280 | 0 |
| Harmonic Sovereign | 500 | 293 |

These are reproducible scenarios, not player win rates. The intended entry point is Champion, with a reason to extract early. A human playtest should check whether the second-floor rise feels fair, whether the early floors hold an Ascendant’s interest and whether exploration makes fuel and loot feel worthwhile.

**Season 1 remains draft.** Development builds show the sealed preview. In production, a draft hides unearned promotions and retains earned discoveries. Demotion leaves pets, routes, records and one-time payouts intact. The season validator rejects activation with missing portrait approvals. Balance sign-off, editorial and art approval, and final promotional material remain human decisions.

## Evidence

The focused Node batches covered all test files. Browser checks covered warming, naming, canceling release, reload, First Light, evolution, retreat, widget care, mobile layout, accessibility, legacy saves, nine emulated viewports, startup and offline use at root and a subpath. The refreshed HUD and canvas baselines passed comparison. The production build and repository policy checks passed. Vite flagged the main JavaScript chunk at approximately 564 kB minified. No physical device, native release build or longitudinal human playtest was included.

## Playtest · 13 December 2026

I used a separate browser profile. A moss egg arrived, I named it Fern, and First Light let me meet a Sproutlet. Feeding and playing changed its evolution forecast. The most interesting decision was whether to pursue Barkub by gaining weight and practicing crawls or let Fern keep growing toward Floraling. A reload kept Fern.

I inspected the debug map and puzzle target to reach the Prism Reach Warden. I gave the test companion Harmonic Sovereign's base combat stats for the fight. Two attacks won it. I extracted with 9 of 12 lantern charges, earned Harmonic Resonance and found the dossier in Signal Codex. This checks the reward path. It leaves unaided navigation, the months of growth and the experience of playing through six floors open for a longer playtest.

The nursery now ignores repeated presses during a reveal, keeps the prompt clear of the HUD and shows daily quest progress. Food previews account for Glutton. The extraction card includes the one-time bond bonus and shows signed amounts once.

### How to see the story

1. Warm the arriving shell and give the companion a name. Choose First Light and then Ascend Now for a short visit, or let the egg incubate.
2. Use Train → Stage Bonding. Play three games and sing twice. Look under System → Signal Codex → Life with your companion. Compare the entries with the new evolution forecast under Evolve.
3. In Explore, find a sigil, solve its puzzle and defeat the Warden. Check the journal after each discovery. In Prism Reach, extract after winning without letting the lantern go out. The return remembers whether you had sung together before that first successful extraction.

The journal gives the six locations a clue and an aftermath each. It also recognizes a week of care and revisits a familiar tune at 35 days. Older saves without an identifiable starting egg omit that memory. A shared collection cannot reliably tell us which egg belonged to which companion.

### Story assessment

The [writing briefs](../art-source/something-in-the-static/docs/writers-v0.4.md) describe creative possibilities. I used them to judge depth, without counting proposed word lengths or extra shells as release requirements. The seven arrivals have distinct sensory details, and the three origin theories remain open. Most species observations are still shared across individuals. The three competing Bio-Hazard field notes are missing. The five original Wardens have hints of duties, with much less development than the Prism Reach dossier. Most discoveries live in a menu. A stronger next scene would let the companion anticipate a familiar care ritual in the room, then use the same behavior to draw attention to a clue on an expedition.
