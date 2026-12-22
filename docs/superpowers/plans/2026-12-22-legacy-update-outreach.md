# Slice 5: Reaching Existing Users on Older Versions — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reach existing `v1.0.0–v1.2.1` users through every channel they touch: an in-app post-upgrade "What's New" + cross-device nudge for silently-upgraded Web/PWA players, a versioned Upgrade Hub on the GitHub Pages front door, structured GitHub Release upgrade notes, and a shareable announcement CLI.

**Architecture:** Share one structured `src/release_notes.js` across `src/whats_new.js` (lazy-loaded by `src/ui/runtime_status.js`), `scripts/build-journal.mjs` (Pages front door), and `scripts/release-notes.mjs` (GitHub Release + shareable announcements). Zero lines added to `src/main.js` or `src/style.css`.

**Tech Stack:** Vanilla ES modules, Node `node:test`, Vite, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-22-legacy-update-outreach-design.md`

## Global Constraints
- Never use `window.alert()`, `window.confirm()`, or `window.prompt()`.
- No inline `<script>` in `index.html` or `journal/index.html`.
- Keep `src/main.js` and `src/style.css` untouched; keep `dist/assets/index-*.js <= 600 KiB`.
- Gate auto-display of `#whatsNewBanner` on `!isLoopbackHost(hostname)` so CI/E2E/visual suites remain deterministic.

---

### Task 1 (Parallel Subagent E): Shared Release Notes & Post-Upgrade Detection (`src/release_notes.js`, `src/whats_new.js`, `tests/whats_new.test.js`)
- Create `src/release_notes.js`, `src/whats_new.js`, `tests/whats_new.test.js` (strict TDD).

### Task 2 (Parallel Subagent F): Pages Upgrade Hub, Release Notes CLI & Docs (`journal/`, `scripts/build-journal.mjs`, `scripts/check-pages.mjs`, `scripts/release-notes.mjs`, `.github/workflows/release.yml`, `README.md`, `docs/sanctuary-sync.md`)
- Upgrade the GitHub Pages front door (`journal/index.html`, `journal/journal.css`, `scripts/build-journal.mjs`, `scripts/check-pages.mjs`).
- Create `scripts/release-notes.mjs` (`--format github` & `--format announce`) and wire into `.github/workflows/release.yml`.
- Update `README.md` and `docs/sanctuary-sync.md`.

### Task 3 (Coordinator): Wire `#whatsNewBanner` & `📜 WHAT'S NEW` Modal in `src/ui/runtime_status.js` + Full Verification & Commit
- Modify `src/ui/runtime_status.js` and `src/ui/runtime_status.css`.
- Verify: `npm test && npm run lint && npm run build && npm run build:pages && node scripts/check-pages.mjs && node scripts/pwa-check.mjs && node scripts/e2e.mjs`.
- Commit Slice 5 cleanly.
