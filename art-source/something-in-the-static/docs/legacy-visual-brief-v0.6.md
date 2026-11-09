# Something in the Static — Creature Art and Iconography Specification

**Version:** 0.6 working proposal, 2026-11-08  
**Status:** Art-direction proposal, not a production asset approval  
**Scope:** One unified visual language for a 240-form roster, seven combat spectra, six dungeon environment families, lineages, and seasonal releases.

## Locked design decisions

- Title: **Something in the Static**.
- Creatures arrive through mysterious Driftfall events; no definitive origin explanation.
- Hybrid artwork: **pixel sprites for interactive play**, **larger illustrations for archive, narrative, key art, and marketing**.
- **Seven combat spectra:** Ignis/FIRE, Abyssal/WATER, Terra/EARTH, Volt/CYBER, Void/VOID, Astral/ASTRAL, Bio-Hazard/POISON.
- **Dragon is a descriptive lineage, not a combat element**. Legacy DRAGON fields must be audited and migrated compatibly; don't silently change damage math.
- 240-form expansion target, six environment families, seasonal location additions.
- Canon creature designs and stats remain governed by the live world reference. This packet does not overwrite existing sprites/species.

## Art direction: the heart within interference

**Core contrast:** small, approachable, expressive creature / vast, beautiful, slightly unsettling signal-formed world. The sanctuary feels like a cherished retro electronic toy; dungeons feel like patterns of reality momentarily resolving out of noise. Do not default to generic neon-on-black cyberpunk or horror-only visuals.

**Shared shape language:** rounded, compressed silhouettes for the young; more distinctive projections and structural detail as stages advance; recurring energy marks rendered consistently at all scales. **Shared color logic:** neutrals support the form; one spectrum-led main accent, one secondary accent, and limited glow. **Shared material logic:** biological textures, shell, stone, circuitry, fog, and light must read similarly in pixel and illustrated versions.

**Working neutral and brand palette** (not the only allowed creature colors): midnight `#101C2B`, deep panel `#14232E`, LCD cream `#F1ECDD`, signal mint `#66DDCD`, arcane violet `#8D82DB`, warm egg amber `#F1D3A1`.

## Master creature design sheet — required before either final production format

For each *distinct form*, deliver: stable ID/name/stage; primary and optional secondary **combat spectra**; 0–N descriptive lineages; one-sentence personality; silhouette thumbnails; front/side/back orthographic or equivalent construction; head/eye/mouth proportions; two signature markings; 4–6 material/palette swatches; expressive range (neutral, delighted, tired, concerned, determined); scale anchor; key animations; illustrated hero pose; sprite pixel simplification map; negative-space and contrast check; provenance and approval status. Preserve identifying traits across evolution where narratively supported, but do not require all branches to share the same shape.

**Three tests:** (1) visible as a unique black silhouette at 32 px; (2) distinguishable from close relatives without relying only on hue; (3) identifiable in the illustration and sprite as the same creature.

### Pixel production

- Begin with **32×32 native pixels** as a feasibility baseline for small Baby/In-Training companions; allow **48×48 or 64×64 native pixels** for highly complex larger stages, keeping their apparent on-screen scale coherent. Do not force a full Champion or Ascendant into 32×32 if it becomes unreadable.
- Use nearest-neighbor integer scaling; no smoothed interpolation. Source frames stay on integer pixel grids.
- Suggested baseline state list: idle, blink, walk/locomote, eat, happy/interact, sleep, hurt, attack, guard, special, faint/recover. Do not require all states of every egg or stationary form; define applicability per stage.
- Prototype frame budgets: idle 4–8, walk 4–8, interactions 4–8, combat 4–12, special bespoke; tune on device, not by arbitrary frame counts. Recommended default playback 6–12 FPS for classic pet motion, with per-animation exceptions.
- Support clear anchor/pivot, hitbox/click target metadata, optional shadow offset, directionality, palette variants, and reduced-motion variant.
- Sprite atlas requires frame rectangles, duration, anchors, animation identifiers, and dimensions in a sidecar manifest. Never infer timing from row position alone.
- Assess desktop 1× rendering and Android densities, floating bubbles, thumbnails, and low-contrast backgrounds.

### Illustration production

- Canonical large image: **2048×2048 px or greater** source with transparent or separable background; preserve editable layered source where feasible. Do not require a painted background for every form.
- Full figure, expression sheet, at least one clear orthographic, key silhouette, texture/marking callouts, and alternate lightweight crop for archive cards.
- Maintain high fidelity to the authoritative design sheet: horn counts, eye shapes, limbs, palette hierarchy, torso mass, markings, and unusual silhouette features may not drift between formats.
- Illustrations can introduce lighting and secondary detail but must not invent capabilities, powers, or anatomy that contradict canon.

## Iconography system

**Master mark:** Driftfall (egg suspended on or emerging from a signal wave). **Secondary mark:** Living Pulse (signal line resolving into a sign of life). **UI container motif:** Sanctuary Window (a soft retro-display frame). All three remain visually related but serve distinct functions.

**Spectra:** unique shapes (not merely recolored circles): Ignis = rising forked flame; Abyssal = tide/drop; Terra = rooted faceted stone; Volt = split lightning circuit; Void = interrupted eclipse; Astral = asymmetric radiant harmonic star; Bio-Hazard = organic three-lobed mutation. Use dedicated symbols rather than standard hazard or radiation signage. Symbol geometry must be checked for game-specific distinction and legibility.

**Lineages:** single-color neutral, descriptive badges. Provisional: Dragon, Beast, Construct, Verdant, Aquatic, Specter, Aberrant, Celestial. Multiple lineages may apply. These tags are not type effectiveness modifiers and should not use the same color language as Spectra.

**Dungeon family marks:** give each of the six environment families a separate cartographic shape; distinguish location/instance and Warden seals by enclosure and framing rather than by new combat colors. Seasonal marks consist of the season glyph + family mark; do not alter core element icons each season.

### Sizes, exports and legibility

- Build as clean, editable **SVG source** with outlined geometry and consistent viewBox; export transparent PNG/WebP as appropriate at **16, 24, 32, 48, 64, 128, 256, 512 px** (only the sizes actually consumed need ship).
- Deliver full-color, monochrome-light, monochrome-dark, and high-contrast treatments. The brand/favicon 16 px variant may have deliberately fewer details than the main logo.
- Icon strokes must be optically adjusted per target size. Avoid relying on a <2-pixel stroke at 24 px. Check distinctness in grayscale, color-vision-deficiency simulation, and against light/dark surfaces.
- Minimum pointer target follows platform accessibility guidance independently of the drawn icon size. Symbols must be paired with text or accessible labels where significance matters.
- Keep small icon silhouettes bold, with a clear foreground/background separation; never encode type via color alone.

## Sample concept directions (NOT approved species replacements)

1. **Solar Hearth Egg → Puffil → Emberpup / Scaleling / Sparkit:** a warm amber shell crossed by one broken mint waveform; the hatchling stays round and soft, while later branches separate clearly into quadruped, draconic, and angular spark-shaped silhouettes. Keep three branches visibly distinct.
2. **Neon Circuit Egg → Bitling → Bytebug / Robopup / Voltkin:** shell circuitry looks like signal paths rather than printed marketing decals; early forms use 2–3 recognizable luminous nodes. Cyber does not imply every creature must be a robot.
3. **Obsidian Eclipse Egg → Gloomkin:** negative-space eye and gently shifting shadow-edge; adorable/expressive in sanctuary, subtly unsettling in dungeon portraits. Preserve visibility against dark backgrounds.
4. **Mecha-Gora (CYBER, Dragon + Construct):** one strong horn/crest silhouette, modular armor masses, tail and circuitry cues that translate down to sprite scale. The concept illustration is exploratory; reconcile with source creature identity and any existing art before approval.
5. **Astral Driftfall / future Astral zone:** overlapping signal arcs and impossible star-map arrangements, but no automatically religious or divine imagery. Frame the Warden as enigmatic instead of automatically antagonistic.

## Naming/file conventions

Use existing stable species IDs; e.g. `mechagora/design/v01/master.sheet`, `mechagora/sprites/idle/front/32/atlas.png`, `mechagora/sprites/idle/front/32/atlas.json`, `mechagora/illustration/archive/v01.png`. Do **not** rename persistent IDs when changing public names. Maintain a manifest containing `speciesId`, `formId`, `stage`, `spectrumIds`, `lineageIds`, `artVersion`, `masterSheet`, `illustration`, `spriteAtlases`, `spriteMetadata`, `license`, `artist`, `approvalStatus`, `sourceCommit`, and `compatibilityVersion`.

## Implementation/approval gates

**Gate 0: Audit** current creature sprites, dimensions, formats, coverage, UI usages, asset licensing, DRAGON behavior, and naming. Report findings without modifying combat.

**Gate 1: Style proof** one small Baby, one branching In-Training, one Dragon-lineage Champion, one Warden, plus the Driftfall brand mark. Verify all in both media at game scale.

**Gate 2: Interface integration** sanctuary, floating widget, Android bubble, battle view, archive, accessible icon labeling and reduced motion.

**Gate 3: Production templates** stable exporter + validation; duplicate-ID detection; missing animation fallback; pixel scaling tests; art/spec parity checklist.

**Gate 4: Batch rollout** proceed in stage-sized and season-sized batches only after gates; budget effort for ~240 form designs plus multiple motion sets, not simply 240 still pictures. Separate outline/design approval from polished art and animation.

## Writer-to-artist handoff

Writers supply appearance notes, signature behavior, resonance clues, anatomy constraints, environment interaction, 3–5 visual hooks, and what must remain deliberately unexplained. Artists return a silhouette and design sheet before finished rendering. Canon approver resolves contradictions. Both teams must distinguish **observed fact** from **in-world hypothesis**.

## Explicitly unresolved

- Whether the game ships 12 egg *forms* or 6 mechanical egg families with cosmetic shell variants (the prior plan proposed 12 counted forms; validate before production).
- Exact type interactions and whether descriptive lineages ever gain mechanical traits.
- Final sprite sizes for large forms, actual animation budgets, app icon final artwork, colorblind/accessibility validation, and seasonal production budget.
- Whether any existing creature designs/names require modernization and how backwards-compatible migrations are handled.
