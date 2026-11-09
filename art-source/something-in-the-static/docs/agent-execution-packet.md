# Agent execution packet — art pipeline v1.0

## Mission
Convert the approved hybrid visual direction into reproducible production outputs that respect existing creature canon and the 240-form expansion plan. This packet supplies templates and illustrative icons, not replacement art for the full roster.

## Hard constraints
- Do not overwrite the original species registry, existing sprite images, UI icons, or persisted IDs without a diff and explicit owner signoff.
- Use `npm run docs:world` as the current game-data truth; compare its SHA/commit to the design intake.
- Keep 7 elemental combat types. `DRAGON` is intended as a descriptive lineage, but audit runtime before any schema migration. Preserve battle behavior pending decision.
- Six dungeon environment families; seasons add dungeon instances/Wardens and challenges, not permanently alter core icon semantics.
- 240-form target is a design objective, not authorization to generate 127 art assets in a single step.
- Existing approved creature silhouettes take precedence over the concept-board Mecha-Gora art.

## First bounded slice (audit and prototype)
1. Locate all existing game art, sprites, component references, public/legacy naming, and licenses. Summarize actual sizes, animation states, image formats, alt-text patterns, and missing species coverage.
2. Run/regenerate `npm run docs:world`; inventory identifiers, typing and evolutionary connections. Test exact DRAGON treatment in damage, registry validation, renderers, and saves.
3. Copy kit to `docs/untracked/sits-art/` or repository-chosen art workspace; maintain clear separation of source, exports, and examples. Do not copy the concept board into app assets as a shipped splash image.
4. Wire icon production into existing build tooling only after verifying how the app loads assets. Prefer optimizable SVG where supported, pre-rasterized icons for pixel-sensitive contexts.
5. Produce 1 approved real species proof from live art: master sheet → 32/48/64px sprite → illustration → atlas manifest → 1× UI screenshot; plus one Warden and three master brand icon tests.
6. Record visual parity checks, type/icon accessibility, reduced-motion, asset size and transparent-alpha integrity.
7. Provide proposed rollout slices and migration plan, with effort estimates tied to measured proof throughput, not assumed zero-cost batch generation.

## Suggested implementation slices
A00 inventory + compatibility assessment; A01 tokens and branded SVGs with legal/visual review; A02 manifest schema and lint; A03 real-creature proof sheet; A04 sprite atlas exporter+runtime; A05 archive illustration integration; A06 responsive UX proofs; A07 lineage migration behind tests; A08 first dungeon/season art package; A09 stage-based production batching.

## Required output each slice
- Evidence: before/after screenshots, diff, build/test commands/results, crop and sprite-render samples.
- Manifest entries with artists/rights, source commit, approval state, native dimensions and animation timing.
- Risk list: any broken rendering, changed combat computation, changed saves, inaccessible colors/icons, missing fallbacks.
- Deferred-feature register (not silent scope expansion).

## Validation
Run `python scripts/validate_assets.py` on kit and project outputs (adapt path flag as needed). This checks supplied SVG/PNG dimensions and the example sprite sidecar; it is not a full app-specific validation of all imported art. Validate actual exported atlas metadata against project schemas.

## Explicit block conditions
Stop if generated art contradicts existing approved anatomy, production usage rights are unclear, changing type tags would alter combat results, exported sprites blur at native size, or the first-prototype parity test fails.
