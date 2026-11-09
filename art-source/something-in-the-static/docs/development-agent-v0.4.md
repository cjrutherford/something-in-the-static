# Something in the Static — Development Agent Implementation Packet v0.4

**Mode:** Plan first, implementation by bounded evidenced slices. **Do not bulk-generate 127 monsters or rename live IDs in one PR.**

## Objective
Evolve the existing Aetheria application into *Something in the Static*: target 240 distinct creature catalog entries, six data-driven dungeon environment families, seasonal named instances and Wardens, and surprise-based repeat-safe egg arrivals. Retain save compatibility and real-world persistent companions.

## Evidence and scope
Grounding: user-provided `docs/world-reference.md` dated 2026-11-08, associated with commit `247aa83`, plus conversation decisions. The actual repo, JSON schema, game logic, saves and assets have **not** been independently inspected. Run `npm run docs:world` and inspect `docs/world-reference.json` before making changes. All names in this document are proposed, not confirmed implementation details.

## Hard constraints
1. **No save breaks:** existing species IDs, evolutions in active instances, age timestamps, battle records and owned creatures must survive updates. Rename *display text* separately from serialized identifiers.
2. **Persistent real-world lives:** no age resets, forced seasonal evolution, season expiration of owned companions, surprise egg auto-hatching into unattended care debt, or compulsory attendance during a limited window.
3. **Controlled randomness:** no player-driven selection of a starter egg species; repeated-arrival protection should avoid sameness without prohibiting legitimate duplicates.
4. **Mystery integrity:** do not resolve egg origins or assign definitive intent to Wardens in UI strings.
5. **Mechanical clarity:** keep existing combat stats/types and clear interface language until compatibility and balance are reviewed.
6. **Content pipeline:** writers/artists submit versioned content that is reviewed, validated and integrated; narrative files must not be allowed to redefine combat mechanics implicitly.

## Source-data audits (blocking workstream S0)
- Enumerate every source element enum and secondary-type usage, especially **DRAGON**, which appears on 3 Champions but is omitted from the list of 7 types. Report current behavior, including damage matchups and UI rendering. Propose either an eighth type or a non-combat `dragon` trait; do not decide silently.
- Check catalog uniqueness, exact count 113, stage enum assignments, evolution edges, missing targets, unreachable targets from each of 6 eggs, cycles, duplicate names, ID drift, entry/exit of Poison routes, and whether seasonal forms already exist.
- Identify all direct references to Aetheria in app title, PWA manifest, package metadata, assets, local storage keys, database migrations, app links, analytics, deep links and user-facing lore.
- Audit dungeon structure: are zones special-cased, is the generator data-driven, are Wardens reused as player-raiseable forms, what is a dungeon 'type' versus a zone, and how do rooms, loot, guardian sigils and extraction interact?
- Inspect renderer and assets for size/frame budgets: pixel sprites for all forms, overlays, icon sizes, animation states and accessibility.
- Validate whether egg choice is currently fixed, RNG-based or player-selectable. Capture repeat probability and availability of multiple companions.
- Flag naming/IP-review candidates such as `Cthulhu`, `Yggdrasil`, `Poseidon`, `Chernobyl`, `Deus-Ex-Machina`, plus brand and trademark collisions. Preserve IDs while proposing user-facing renamed display strings where appropriate.
- Source excerpt of convergence notes is truncated; do not invent or assume the remaining art descriptions.

## Target coverage and acceptance
240 stage entries total: Eggs 12, Babies 12, Training 42, Rookie 70, Champion 62, Ascendant 42. +127 versus inventory. These are **portfolio-level quotas**, not a requirement to generate all content immediately. Ensure variety across the seven combat elements (Poison included), secondary-element combinations and silhouettes. Do not interpret seven combat elements as seven egg families.

Every added form must include: stable ID; display name; stage; primary/optional secondary type validated against authoritative enum; base stats/role; ability and special; legal evolution edges or terminal state; attainable path from at least one ordinary egg or explicit supported encounter mechanic; sprite/icon requirements; writer-facing short personality and ecology; optional seasonal provenance. No dead ends unless marked terminal by design.

**Evolution fairness:** compare average branching opportunities per starting egg, eventual Ascendant attainability, number of unique lines per type, and progression/training feasibility across real-time stage durations. Run reachability and balance simulation; identify monopoly bottlenecks and under-served type pairings. Do not mechanically inflate stats merely because a new form is seasonal.

## Proposed registry design (adapt to existing repo conventions)
```ts
type ContentStatus = 'draft' | 'reviewed' | 'released' | 'retired';
type SignalSpectrum = 'FIRE'|'WATER'|'EARTH'|'CYBER'|'VOID'|'ASTRAL'|'POISON';
type DungeonFamily = 'TERRA'|'IGNIS'|'ABYSSAL'|'VOLT'|'VOID'|'ASTRAL';
interface SpeciesEntry {
  id: string; displayName: string; stage: number;
  primaryType: SignalSpectrum; secondaryType?: SignalSpectrum;
  evolvesTo: string[]; seasonId?: string; availabilityPolicy?: string;
  loreRef?: string; spriteSetRef?: string; status: ContentStatus;
}
interface DungeonInstance {
  id: string; name: string; family: DungeonFamily; seasonId: string;
  generatorProfileId: string; roomPoolIds: string[]; guardianId: string;
  challengeRuleIds: string[]; rewardPoolId: string; loreRef?: string;
  availabilityPolicy: 'permanent'|'rotating'|'event';
}
interface SeasonManifest {
  id: string; title: string; releaseVersion: string;
  dungeonInstanceIds: string[]; newSpeciesIds: string[];
  wardenIds: string[]; challengeIds: string[]; loreEntryIds: string[];
  postSeasonAccess: 'permanent'|'archive'|'rotation';
}
```
These are **illustrative data contracts**, not commands to replace working code. Separate immutable runtime IDs from copy, lore labels, visuals, and localized names. Store a version/schema marker and support migrations.

## Egg arrival protocol
- Eligible pool comes from all currently accessible egg families (the baseline includes six; expansion targets 12 forms grouped into six). Eligibility can include unlocked content but not opaque hard-gated paywalls.
- Select with a **weighted draw**; apply a bounded recency penalty and a modest never-seen bonus with normalized weights. Keep every eligible egg with nonzero probability unless a documented safety/eligibility rule overrides it.
- Maintain player-level histories of actual eggs received and egg **family** as well as specific form. Protect diversity at both levels, not just sprites.
- Offer an optional **diversity guarantee** across a bounded number of eligible common arrivals, preserving legitimate rare results. Document precise behavior and test it statistically.
- Separate `arrival_created` from `care_started`: a pending egg can wait in a safe inbox/nursery until claimed, without age/health deterioration. Decide whether incubation begins at claim, not at server notification.
- RNG must be seeded/recorded or otherwise auditable for reproducible tests; never imply users can choose an arrival by refreshing the UI.
- Ensure existing creatures and multiple simultaneous companions do not bias the RNG unexpectedly or create performance issues.

## Six dungeon families + seasonal instances
Existing: Sunlit Plains/Terra, Ember Ridge/Ignis, Abyssal Reef/Abyssal, Cyber Grid/Volt, Void Nexus/Void. Add Astral generator profile and first named Astral instance **as a proposal requiring design review**. Poison remains a cross-family anomaly overlay; do not assume it is a seventh dungeon family.

Build dungeon generator around composable **family profile** (tiles, room-selection bias, environmental hazards, palettes, ambient sound), **instance profile** (named place, floor count/difficulty, signature rooms, Warden/sigil logic, loot), **season additions** (new instances, Wardens, challenge rule sets), and **anomaly overlay** (e.g., Bio-Hazard contamination). Existing 12 room categories are reusable building blocks, not limits on future set dressing.

For every new dungeon: navigable generation with verified sigil placement, reachable Warden, clear enemy intent, viable extraction, deterministic test seeds, accessibility/readability tests, encounter balance and loot economy. Guardian rewards should not be essential for caring for a companion.

## Seasonal design
The six families persist; seasons **add new named locations**, Wardens, narrative fragments and encounter modifiers. Avoid season-exclusive power creep or removing story content. Proposed cadence: **12–16 weeks for initial planning**, subject to workload and player behavior. Long-lived creatures require old and new evolution routes to remain attainable after the season ends.

Proposed cumulative expansion milestones (capacity targets, not calendar promises):
| Release | Cumulative forms | Added forms | Dungeon/season aim |
|---|---:|---:|---|
| Baseline | 113 | — | Existing five instances |
| Foundation expansion / Season 1 | 160 | 47 | Astral sixth family + 2 named locations, 2 Wardens, challenge rules |
| Season 2 | 200 | 40 | 2+ instances across distinct families, new Wardens and anomaly rules |
| Season 3 | 240 | 40 | 2+ instances, new Wardens, conclusion of first *arc* but not egg origin mystery |

Do not release 40+ forms without art and QA capacity; split releases internally if necessary. Seasons are **content releases** rather than deletions of old content. Favor permanent or archive-accessible dungeons; any rotations must have clearly documented alternative paths to progression rewards.

## Example seasonal narrative arc (illustrative, not canon)
- **S1 — The Far Harmonics:** first fully accessible Astral environment. Clues about nonlocal resonance; a Warden that seems to anticipate arrivals.
- **S2 — The Broken Chorus:** familiar zones reveal contradictory transmissions and Bio-Hazard anomalies; Wardens exhibit differing responses to the same sigil.
- **S3 — The Returning Tide:** new named dungeon instances uncover evidence pointing to several origin theories at once; no official resolution.

## Implementation slices / evidence gates
- **S0 Inventory audit:** report live data and discrepancies, graph validation, list of assets and naming hazards; approval gate.
- **S1 Content contracts:** versioned registries, schema and validation; fixture parity with old data, zero diff in existing saves.
- **S2 Egg fairness:** new controlled RNG, arrival history, pending sanctuary claim workflow; simulations and migration tests.
- **S3 Dungeon-family abstraction:** extract hard-coded data into profiles, verify old five locations parity and reproducible seeds.
- **S4 Astral slice:** one Astral instance + Warden as a vertical slice; end-to-end test with loot, sigil, extraction and lore.
- **S5 Season manifest:** live and archived content registration, new challenge rules, content availability and existing-companion safety checks.
- **S6 Creature content pipeline:** batch authoring/import, species graph checks, sprite completeness, combat balance, lore IDs and localization validation.
- **S7 First expansion batch:** create only a reviewable set of new forms (e.g. one additional egg/baby pair with a small branch), verify art/UX and expand in batches.
- **S8 Seasonal packaging:** release checklists, regression snapshots, rollback and telemetry, then season release approval.

Each slice requires: objective, constraints, changed files, acceptance checks, test commands/results, screenshots if UI changes, save compatibility evidence, updated `npm run docs:world` reference and deferred work ledger. Do not mark complete on code changes alone.

## Test and acceptance matrix
- Registry schema strictness; duplicate IDs; invalid element type; DRAGON policy resolved; all evolution references valid; DAG/cycle policy; reachability of all intended forms.
- Same save loaded before and after rebrand/content update; existing creatures keep identities, ages, evolutions and skills.
- RNG Monte Carlo plus property tests: eligible support, repeat-run diversity, no starvation, deterministic seeded behavior, no easy rarity exploit via restart.
- Dungeon generation across hundreds of seeds per family: accessible guardian, sigil route, extraction, no disconnected essential room, challenge rules and hazards respect difficulty.
- Seasonal manifests: no missing asset or unavailable required evolution, archive/rotation behavior and backward compatibility.
- Accessible responsive sanctuary/widget/mobile bubble UI and readable pixel art at actual device scale.
- Writer-generated story entries never modify mechanical balance without separate design approval.

## First response required from development agent
Return an **audit and implementation plan only**: (1) factual repo findings with file references, (2) outstanding contradictions and recommended resolution choices, (3) precise bounded slices, (4) migration risks, (5) estimate by team role/asset burden rather than fabricated dates, (6) tests available now versus missing. Await owner approval before broad mutations.
