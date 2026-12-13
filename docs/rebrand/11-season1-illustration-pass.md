# Season 1 Illustration Pass

**Executed:** 2026-11-14
**Scope:** six Astral forms — Prism Shard Egg, Glintling, Chimelet, Sonari, Prismarch, Harmonic Sovereign
**Status:** draft masters for owner review. Not approved for runtime integration.

---

## 1. Why vector masters

The hosted image-generation routes available in this environment were not usable
(no credits on either the OpenRouter or OpenCode image account). Rather than ship
nothing, the six masters were authored as **editable SVG vector art** and
rasterised at 2048×2048 with headless Chrome. That keeps the deliverable
reviewable and editable now, without a model dependency or a licence ambiguity.

- Masters: `art-source/species/<id>/illustration.svg`
- Renders: `art-source/species/<id>/illustration.png` (2048×2048, transparent)
- Previews: `art-source/species/<id>/illustration-64.png`
- Review sheet: `art-source/species/season1-astral-contact-sheet.png`
- Small-size strip: `art-source/species/season1-astral-128px-strip.png`
- Provenance registry: `art-source/illustrations.json`

Rebuild:

```bash
npm run illustrations:build   # SVG → 2048 PNG
npm run illustrations:sheet   # 3×2 review contact sheet
npm run sheets:build          # refresh design sheets + index
```

`sheets:build` no longer deletes the species folders, so illustrations survive
sheet regeneration.

---

## 2. Shared visual system

| Token | Use |
|---|---|
| Midnight violet `#2e1065` / `#4c1d95` | deep body shadow, outline support |
| Orchid `#a855f7` / `#e879f9` | primary Astral body |
| Pearl `#fffbeb` / `#fce7f3` | belly, highlights, shell |
| Signal cyan `#67e8f9` | echo, refraction, eyes |
| Harmonic gold `#fbbf24` / `#fde68a` | crown, chevrons, notes, relics |
| Ink outline `#1a0b2e` | clean readable silhouette |

Recurring motifs:

- a **three-chevron** mark (the lineage signature)
- concentric **signal rings** behind the body
- a floating **musical note** as the Astral tell
- crystal facets and a gold/cyan rim light
- the same eye language across the line

The sprite pipeline stays untouched. These are illustrations for the archive,
design review and future Codex portraits; the running game still uses the
procedural 32×32 silhouettes until an illustration is approved and the sprite
derivative exists.

---

## 3. The six forms

| Form | Read | Design intent |
|---|---|---|
| **Prism Shard Egg** | faceted orchid shell, warm core, orbiting notes | a shard of folded light; the golden core is the companion already listening inside |
| **Glintling** | tiny pearl-bodied hatchling, one shard horn, shy stance | the first clear note; round, vulnerable, curious |
| **Chimelet** | bell-shell body, chime tubes, glowing clapper | the shell learns chords; playful rather than regal |
| **Sonari** | tall-eared listener, crystal shoulder plates, tuning-fork tail | maps a room by sound; confidence and alertness |
| **Prismarch** | crowned conductor, prism mantle, light baton, echo duplicates | a walking chord; regal, deliberate, leading an unseen orchestra |
| **Harmonic Sovereign** | colossal wave-robed sovereign, orbital rings, signal eye | the Static played like an instrument; scale and calm rather than aggression |

The line reads as one family: shell → body → bell → swift listener → conductor →
cosmic sovereign. The **Harmonic Sovereign** is the only form that loses a
conventional lower body, deliberately: it has become the standing wave.

![Season 1 Astral illustration review sheet](../evidence/phase8/03-season1-astral-contact-sheet.png)

![64/128 px readability strip](../evidence/phase8/04-season1-astral-128px-strip.png)

---

## 4. Review checklist

### Per-form review

| Form | Silhouette | Palette | Continuity | Approved |
|---|---|---|---|---|
| Prism Shard Egg | [ ] | [ ] | [ ] | [ ] |
| Glintling | [ ] | [ ] | [ ] | [ ] |
| Chimelet | [ ] | [ ] | [ ] | [ ] |
| Sonari | [ ] | [ ] | [ ] | [ ] |
| Prismarch | [ ] | [ ] | [ ] | [ ] |
| Harmonic Sovereign | [ ] | [ ] | [ ] | [ ] |

For each form:

- [ ] silhouette reads at 512 px and at 64 px
- [ ] palette holds on dark and light backgrounds
- [ ] eye/face language matches the lineage
- [ ] three-chevron mark is present and not mistaken for UI
- [ ] evolution continuity is obvious against its neighbours
- [ ] no borrowed franchise anatomy or logos
- [ ] transparent master has clean edges
- [ ] provenance and licence are accurate

Approval flow:

1. Review the contact sheet.
2. Mark individual masters `approved` or request changes in
   `art-source/illustrations.json`.
3. For approved forms, derive the 32×32 sprite recipe before replacing the
   in-game silhouette.
4. Only then wire an archive/Codex portrait into the app.

---

## 5. Known limitations

- These are **stylised vector illustrations**, not painted key art. They are a
  coherent, editable first pass.
- No expression sheet, side/back construction, or material close-up yet.
- The **Harmonic Sovereign** halo is a soft filled field; it may need a cleaner
  transparent falloff before print or t-shirt use.
- The floating notes use a soft glow that reads as slightly heavy at thumbnail
  size; a designer may prefer a flat gold note for the 64 px crop.
- No 32×32 sprite derivatives exist yet; the procedural silhouettes remain live.
- No runtime integration exists for these drafts.

---

## 6. Files

```text
art-source/illustrations.json
art-source/species/egg_prism/illustration.svg
art-source/species/egg_prism/illustration.png
art-source/species/glintling/illustration.svg
art-source/species/glintling/illustration.png
art-source/species/chimelet/illustration.svg
art-source/species/chimelet/illustration.png
art-source/species/sonari/illustration.svg
art-source/species/sonari/illustration.png
art-source/species/prismarch/illustration.svg
art-source/species/prismarch/illustration.png
art-source/species/apex_harmonic/illustration.svg
art-source/species/apex_harmonic/illustration.png
art-source/species/season1-astral-contact-sheet.png
scripts/render-illustrations.mjs
scripts/build-illustration-contact-sheet.py
```
