# Slice 2: First-Pet Guidance — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate first-pet softlocks and menu overwhelm by adding step preparation (fresh hatchling appetite + starter sill find), in-drawer `"✦ NEXT STEP"` spotlighting with progressive Egg/Baby card calm, chapter progress indicators, and one-tap coach actions through Chapters I–III.

**Architecture:** Extend `src/onboarding.js` with pure helpers (`prepareGuidedStep`, `resolveStepPresentation`, `guidedCardState`) and streamlined Chapter II progression; wire them into `src/ui/coach.js`, `src/ui/onboarding.css`, and `src/main.js` drawer rendering while keeping all files within `scripts/lint.mjs` line and bundle budgets.

**Tech Stack:** Vanilla ES modules, Vite, Node `node:test`, Chrome CDP.

**Spec:** `docs/superpowers/specs/2026-12-22-first-pet-guidance-design.md`

## Global Constraints
- Never use `window.alert()`, `window.confirm()`, or `window.prompt()`.
- Stay within `scripts/lint.mjs` line budgets (`src/main.js <= 3100`, `src/renderer.js <= 1920`, `src/style.css <= 2400`) and 600 KiB main JS bundle budget.
- Keep existing `AETHERIA_ONBOARDING` persistence & sync snapshot format compatible.
- Follow TDD strictly: failing tests first, verify failure, implement minimal passing code, verify green.

---

### Task 1: Pure First-Pet Guidance Logic (`src/onboarding.js` + `tests/onboarding.test.js`)

**Files:**
- Modify: `src/onboarding.js`
- Modify: `tests/onboarding.test.js`

- [ ] **Step 1:** Add failing unit tests in `tests/onboarding.test.js` for `prepareGuidedStep`, `resolveStepPresentation`, `guidedCardState`, and Chapter II → III unlock without a 3-day streak gate.
- [ ] **Step 2:** Run `node --test tests/onboarding.test.js` and verify failure.
- [ ] **Step 3:** Implement the updates in `src/onboarding.js` (Chapter II metadata + moving `streak` to `side`, `prepareGuidedStep`, `resolveStepPresentation`, `guidedCardState`).
- [ ] **Step 4:** Run `node --test tests/onboarding.test.js` and verify green.

---

### Task 2: Coach Card Progress, One-Tap Shortcuts & In-Drawer Spotlight (`src/ui/coach.js` + `src/ui/onboarding.css` + `src/main.js`)

**Files:**
- Modify: `src/ui/coach.js`
- Modify: `src/ui/onboarding.css`
- Modify: `src/main.js`

- [ ] **Step 1:** Update `src/ui/coach.js` to use `prepareGuidedStep` (with `bringHome` + `FIND_DELAY` + `onSillReady` callback), `resolveStepPresentation`, chapter progress pips/bar, one-tap action shortcuts, auto-hide caption when its target drawer is open, and expose `activeGuide(screenMode)` + `cardState(screenMode, card)` helpers.
- [ ] **Step 2:** Style `.coach-progress`, `.drawer-guide-banner`, `.coach-spotlight-card`, `.coach-next-pill`, and `.stage-later-card` in `src/ui/onboarding.css`.
- [ ] **Step 3:** Wire all guided `actions` (`warm`, `name`, `hatch`, `feed`, `play`, `clean`, `sleep`, `wake`, `train`, `evolve`, `expedition`), `onSillReady`, and in-drawer spotlight + banner rendering in `src/main.js` (keeping `src/main.js <= 3100` lines).

---

### Task 3: Full Verification (Unit + Lint + Build + E2E + UI Usability Audit) & Commit Slice 2

- [ ] **Step 1:** Run `npm test && npm run lint && npm run build`.
- [ ] **Step 2:** Run `node scripts/e2e.mjs && node scripts/ui-usability-audit.mjs` plus a fresh-egg guided walkthrough check verifying First Meal succeeds immediately after First Light and starter sill find appears after waking from Chapter I.
- [ ] **Step 3:** Commit Slice 2 cleanly.
