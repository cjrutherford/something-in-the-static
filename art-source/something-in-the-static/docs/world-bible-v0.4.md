# Something in the Static — World Foundation v0.4

Status: **proposed creative canon**, subject to owner approval. Source: user-provided live-data inventory dated 2026-11-08; repository implementation not independently inspected.

## Brand promise
A small, unexpected life arrives through the interference on a screen. You raise it over real-world months. Together, you can discover a larger reality made tangible by signals.

**Editorial north star:** “Where a creature comes from is a mystery. Who it becomes is a relationship.”

## Established player-facing premises
- **The Static** behaves like interference at the surface and increasingly like explorable reality at depth. This is an observation, not an explanation of its origin.
- **The Drift** consists of currents moving objects, fragments and eggs through the Static.
- **Driftfall** (provisional term) is the arrival of an egg at a sanctuary. The player discovers rather than picks the arriving egg.
- The origins of eggs are **unresolved**. Three viable interpretations coexist: natural emergence, deliberate transmission, remnants of a lost civilization. None is authoritative.
- **Resonance** describes a creature's affinity and its changing relationship to its caretaker and environment; it must not replace clear gameplay terms like Feed/Guard/Focus.
- **Wardens** guard thresholds. Their construction, origin and motives are not settled. A dungeon's Warden can be antagonistic without being categorically evil.
- Individual companions persist through real time; seasons never reset or obsolete the bond.

## Observational principles (not necessarily proven laws)
1. Resonance: signals interact, amplify, suppress and distort one another.
2. Persistence: some patterns endure beyond a visible source.
3. Drift: currents transport eggs and other objects; destinations are not fully predictable.
4. Perception: observers may see different facets of one signal structure, but not all reports are equally reliable.
5. Uncertainty: no verified explanation establishes the ultimate origin of the Static, eggs or Wardens.

## Existing game inventory (preserve IDs pending audit)
- 113 distinct catalog entries by listed stage: 6 eggs / 6 babies / 19 in-training / 31 rookies / 28 champions / 23 ascendants.
- 7 listed combat elements: FIRE, WATER, EARTH, CYBER, VOID, ASTRAL, POISON.
- 6 starter egg families: Solar Hearth, Abyssal Trench, Overgrown Moss, Neon Circuit, Obsidian Eclipse, Nebula Stardust.
- 5 existing expedition locations: Sunlit Plains (Terra), Ember Ridge (Ignis), Abyssal Reef (Abyssal), Cyber Grid (Volt), Void Nexus (Void).
- 12 existing room types and 9 arena challengers.
- Confirm all counts, graph reachability, and live IDs against the generated JSON before implementation.

## Seven signal spectra (lore layer over existing combat types)
| Internal type | Lore-facing spectrum | Observable character | Worldbuilding caution |
|---|---|---|---|
| FIRE | Ignis / Ember | heat, transformation, energy | not automatically evil/destructive |
| WATER | Abyssal / Tidal | currents, accumulation, echoes | not equivalent to all memory |
| EARTH | Terra / Foundation | persistence, structure, growth | stable does not mean immutable |
| CYBER | Volt / Circuit | ordered transmission, executable patterns | does not prove an intentional engineer |
| VOID | Void / Null | absence, suppression, discontinuity | not automatically death or evil |
| ASTRAL | Astral / Harmonic | distance, synchrony, warped perspective | no definitive cosmic-origin claims |
| POISON | Bio-Hazard / Mutagenic | contamination, adaptive patterns | no assumption yet that it can ONLY originate by mutation |

**Dragon issue:** the source inventory contains DRAGON as a secondary type for Ignis-Rex, Mecha-Gora and Tide-Leviathan, although the element list has only seven types. This is a schema/canon blocker. Do not silently introduce an eighth combat type; audit and decide whether DRAGON is an undocumented type, a legacy tag, or a creature trait.

## Dungeon taxonomy
Six **environment families**: Terra, Ignis, Abyssal, Volt, Void, Astral. The existing five expedition locations remain specific **instances** under their families. The sixth family needs its first Astral location. **Bio-Hazard** is initially proposed as a cross-family anomaly/overlay, *not* a seventh generator. This is a creative proposal pending engineering feasibility.

A new season introduces named dungeon instances, Wardens, challenges, discoveries and rewards; it does not require rebuilding a separate generator for each location.

## Roster expansion target
Target **240 distinct stage entries**, +127 above the 113 inventory:

| Stage | Existing | Target | New |
|---|---:|---:|---:|
| Egg | 6 | 12 | 6 |
| Baby | 6 | 12 | 6 |
| In-Training | 19 | 42 | 23 |
| Rookie | 31 | 70 | 39 |
| Champion | 28 | 62 | 34 |
| Ascendant | 23 | 42 | 19 |
| **Total** | **113** | **240** | **127** |

Two egg appearances/families per each of the six original arrival spectra, with 12 associated baby entries; egg visuals and ancestry may hint at affinity but **must not guarantee** the final evolutionary form. Count only distinct catalog forms, not skins. Protect convergent evolution, where multiple histories can lead to the same later form.

## Major unanswered questions reserved for story exploration
- Do the currents originate from natural processes, deliberate signals, or the remains of a catastrophe?
- Why are Wardens protecting boundaries? Are they protecting what is inside, or what is outside?
- Why do some patterns persist, and how much does observation change the experience?
- Why are there six ordinary starter affinities but a seventh combat element?
- Do creatures remember the Drift, or do people project meaning onto their behavior?

## Editorial rules
- Facts established by gameplay/data are hard constraints until explicitly revised and migrated.
- A writer's character may be mistaken; a narrator need not be omniscient.
- Preserve warmth, humor and mundane caretaking alongside mystery and occasional danger.
- Avoid compulsory reading as a prerequisite for core pet care.
- Do not turn an Ascendant into an impersonal deity that loses the companion relationship.
- Do not make neglected care, missed time-limited events, or unavailable rare eggs necessary for the main story.
- Avoid assuming the proper names of existing apex creatures are legally cleared; audit apparent third-party references and sensitive real-world disaster naming with creative/legal review.

## Content classification
Every authored claim receives one tag: `CANON_OBSERVED`, `CANON_DECLARED`, `IN_WORLD_THEORY`, `UNRELIABLE_RECORD`, `PROPOSAL`, `REJECTED`. The last three can be revised without retroactively rewriting gameplay facts. Never promote theory to declared canon automatically.
