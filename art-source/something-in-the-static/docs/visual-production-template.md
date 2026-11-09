# Visual production template v1.0

## Authority and intent
This is a **production kit**, not approval to overwrite the game's existing assets. The supplied concept board is an exploratory reference and its illustrated Mecha-Gora depiction is not authoritative. The live `npm run docs:world` output and inspected original sprites are authoritative for existing creatures; review names and appearance before replacement. Design work must not modify balance, evolution graph, save IDs, or combat math.

## The look
**Warm life / vast interference.** Companion surfaces use clean silhouettes, emotional eyes and soft phosphor light; exploration surfaces use layered signal-wave structures, ancient frequency architecture and restrained distortion. Maintain the same palette, anatomy and signature marks across pixel sprites and illustrated portraits. Avoid copying existing monster franchises, standard hazardous-material logos or real-world disaster imagery.

## Three working brand marks
- `driftfall` is the preferred main symbol: an egg carried by waves. Primary candidate, NOT finalized legal or visual identity.
- `living-pulse` for connection, first contact, status.
- `sanctuary-window` for desktop/widget UX; not a substitute for the primary brand mark.
Each symbol has editable SVG masters, PNG exports, monochrome variants. Master wordmark typography is still exploratory: no trademark clearance or font licensing claim is made.

## Seven spectra (combat)
`FIRE` Ignis; `WATER` Abyssal; `EARTH` Terra; `CYBER` Volt; `VOID` Void; `ASTRAL` Astral; `POISON` Bio-Hazard. Icons are fixed visual identifiers across seasons. Bio-Hazard is an element but has no current starter egg. These are not exact in-game canonical palettes until approved.

## Eight provisional lineages (descriptive only)
Dragon, Beast, Construct, Verdant, Aquatic, Specter, Aberrant, Celestial. They are orthogonal to elemental types and can stack. DRAGON is a legacy secondary typing in three Champions and must be audited; **never silently strip an effective battle type**. Additional lineage tags are proposals requiring taxonomy review.

## Form development sequence
1. Inspect existing art and generated world-reference entry, record SHA/commit and current visual traits.
2. Complete `templates/creature-design-sheet.md` and obtain design signoff.
3. Produce 3 silhouettes and compare with nearest relatives; select one.
4. Establish 4–6 material/color swatches, front/side/back, expressions, and approved signature markings.
5. Render pixel source at native integer grid (32, 48 or 64 px), and illustrated source at >=2048 px; maintain identical anatomy/markings.
6. Create baseline idle, walk, interact, sleep and applicable combat animations; use separate applicability policy for eggs.
7. Export transparent atlases with durations and anchors in sidecar JSON; nearest-neighbor scaling only.
8. Check 16/24/32 px UI symbols, 32/48/64 px species in actual screens, grayscale/color vision, reduced motion, and semantic labels.
9. Write manifest, run validator, obtain signoff. Only then integrate, guarded by feature flag or reversible staged rollout.

## Pixel art measurements
- 32×32 native sprites for small forms (illustrative baseline); 48 or 64 for large/complex forms. Never scale down a 2048 illustration and label it pixel art.
- Integer pixel positions, no anti-aliased sprite pixels, transparent background. Use nearest-neighbor scaling.
- Initial cadence 6–12 FPS, state-specific timing in sidecar; default plan 4–8 frames per loop with exceptions.
- Anchor must remain stable across frames, even when pose changes; no clipping in transparent padded atlas.
- Idle, walk, interact, sleep, hurt, attack, guard, special, recover optional by form; stationary egg requires far less.

## Illustration measures
- Editable master, 2048×2048 minimum square preferred; illustration and sprite belong to one approved design sheet.
- Transparent character art plus optional separate environment plate; preserve revisions and attribution.
- Include readable archive crop and expression sheet. World-building embellishments must not imply unimplemented powers.

## Icon system and technical specs
- SVG viewBox 100×100, transparent background, geometry-owned glyphs, palette tokens in `templates/design-tokens.json`.
- Rasters at 16,24,32,48,64,128,256,512 px; small PNG export is for previews, and may require manual pixel optical correction before shipping.
- Variants: full color, light monochrome, dark monochrome. Test against both themes, high contrast, grayscale and color-blindness simulations.
- Do not use hue alone to differentiate spectra; lineages use neutral marks and never claim element advantage.
- Product icon must have simplified 16-px-specific rendition; poster art is not usable as a favicon or the shipped app icon.
- Avoid flashing; user-controllable reduced motion. Touch targets are independent from art extent.

## Acceptance gates
G0 verify live art/data usage and current assets; G1 approve 4 vertical-slice proofs (Puffil or Bitling, branching In-Training, Mecha-Gora, one Warden) plus the Driftfall mark; G2 integrated UI proof (sanctuary, widget, mobile bubble, archive, battles); G3 exporter and static validator; G4 production batches for 240 forms and seasonal areas. Stop before bulk renders if G1 fails. Each gate requires screenshots at actual size, artifact inventory, license, reviewer signoff, and regression results.

## Rights and safety
Record human/AI creation provenance, model/tool and input ownership where relevant. Do not request identifiable existing franchise monster designs. Writer material requires rights clearance and canon approval before implementation.
