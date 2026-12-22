# Slice 4: In-App Update Notifications — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add reliable, non-blocking, platform-aware in-app update notifications and manual update checks for Web/PWA, Android APK, and Linux Desktop builds.

**Architecture:** Inject `__APP_VERSION__` + emit `dist/version.json` in `vite.config.js`; bypass `version.json` caching in `public/sw.js`; build the pure, ETag/TTL/dismiss-aware update engine in `src/updates.js`; and wire the dismissible update banner + Tools version/check controls in `src/ui/runtime_status.js` + `src/ui/runtime_status.css`.

**Tech Stack:** Vanilla ES modules, Vite, Service Worker, GitHub Releases API, Node `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-22-in-app-update-notifications-design.md`

## Global Constraints
- Never use `window.alert()`, `window.confirm()`, or `window.prompt()`.
- Add 0 lines to `src/style.css` and stay within all `scripts/lint.mjs` budgets (`dist/assets/index-*.js <= 600 KiB`).
- Skip background network checks on `127.0.0.1` / `localhost` so CI, E2E, PWA, and visual suites remain deterministic.

---

### Task 1 (Parallel Subagent C): Pure Update Engine (`src/updates.js` + `tests/updates.test.js`)
- Create: `src/updates.js`, `tests/updates.test.js` (strict TDD).

### Task 2 (Parallel Subagent D): Vite Version Injection & SW Cache Bypass (`vite.config.js` + `public/sw.js`)
- Modify: `vite.config.js`, `public/sw.js`
- Verify: `npm run build && node scripts/pwa-check.mjs`

### Task 3 (Coordinator): Runtime Banner & Tools UI Wiring (`src/ui/runtime_status.js` + `src/ui/runtime_status.css`) + Full Verification
- Modify: `src/ui/runtime_status.js`, `src/ui/runtime_status.css`
- Verify: `npm test && npm run lint && npm run build && node scripts/pwa-check.mjs && node scripts/e2e.mjs && node scripts/ui-usability-audit.mjs`
- Commit Slice 4 cleanly.
