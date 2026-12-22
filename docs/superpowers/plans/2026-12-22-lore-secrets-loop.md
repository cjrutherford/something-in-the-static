# Slice 3: Lore & Secrets Loop — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Weave 6 solvable multi-clue Mystery Threads, interactive Static Intercept encounters, dungeon room lore hooks, and a lazy-loaded Signal Codex Mystery Archive into everyday gameplay without exceeding line or bundle budgets.

**Architecture:** Raise `MAX_KEYS` in `src/season_records.js` (64→256); put lightweight clue/mystery evaluation in `src/mysteries.js` and lazy-loaded prose/choices/dossiers in `src/lore/mystery_data.js`; hook dungeon rifts/campfires/befriending in `src/dungeon_riddles.js` + `src/adventure.js`; extract Codex drawer markup from `src/main.js` into `src/ui/codex_view.js`; and present interactive Static Intercepts + unread Codex cues via `src/ui/lore_loop.js` + `src/ui/lore_loop.css`.

**Tech Stack:** Vanilla ES modules, Vite dynamic `import()` chunk splitting, Node `node:test`, Chrome CDP.

**Spec:** `docs/superpowers/specs/2026-12-22-lore-secrets-loop-design.md`

## Global Constraints
- Never use `window.alert()`, `window.confirm()`, or `window.prompt()`.
- Preserve unconfirmed 3 egg-origin theories invariant: no lore/mystery copy may contain `confirmed`, `proven`, or `canon`.
- Stay within `scripts/lint.mjs` budgets: `src/main.js <= 3100`, `src/style.css <= 2400`, `src/adventure.js <= 1090`, `dist/assets/index-*.js <= 600 KiB`.
- Keep all existing tests (`tests/journal.test.js`, `tests/lore.test.js`, `tests/dungeon_riddles.test.js`, `tests/sanctuary_sync.test.js`) passing.

---

### Task 1 (Parallel Subagent A): Bounded Records + Mystery Engine + Lazy Lore Catalog + Unit Tests
- Modify: `src/season_records.js` (`MAX_KEYS = 256`)
- Create: `src/mysteries.js`
- Create: `src/lore/mystery_data.js`
- Create: `tests/mysteries.test.js`

### Task 2 (Parallel Subagent B): Dungeon Room Lore Hooks (`resolveRoomLore`) + Tests
- Modify: `src/dungeon_riddles.js`
- Modify: `src/adventure.js` (<= 10 lines added)
- Modify: `tests/dungeon_riddles.test.js`

### Task 3 (Coordinator): Codex Extraction + Static Intercept UI Controller + Main Wiring + Full Verification
- Modify: `src/ui/codex_view.js` (add `codexDrawerMarkup` + async mystery archive renderer)
- Create: `src/ui/lore_loop.js` + `src/ui/lore_loop.css`
- Modify: `src/main.js` (extract inline Codex drawer to reclaim ~50 lines, wire `loreLoop` + unread badge on `SYSTEM`)
- Verify: `npm test && npm run lint && npm run build && node scripts/e2e.mjs && node scripts/ui-usability-audit.mjs`
- Commit Slice 3 cleanly.
