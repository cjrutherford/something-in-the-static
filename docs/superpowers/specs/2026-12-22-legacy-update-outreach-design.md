# Slice 5: Reaching Existing Users on Older Versions — Design Spec

Date: 2026-12-22
Status: Approved for execution
Part of 6-slice roadmap:
1. UI Usability & Layout Audit *(completed)*
2. First-Pet Guidance *(completed)*
3. Lore & Secrets Loop *(completed)*
4. In-App Update Notifications *(completed)*
5. **Reaching Existing Users on Older Versions** *(this spec)*
6. Web & Desktop Pop-Out Parity

---

## Problem Statement

Users running `v1.0.0–v1.2.1` do not yet have Slice 4's in-app update checker:
- **Web / Installed PWA users** will automatically receive the new build on their next navigation/reload via `public/sw.js` (`v10`, network-first navigation), but without a post-upgrade notice they won't realize what changed or remember to update companion Android/Linux installs synced to the same account.
- **Installed Android APK & Linux Desktop users (`v1.0.0–v1.2.1`)** bundle all assets offline and make zero update-endpoint requests (their only outbound network calls are opt-in Optimistic Tanuki OAuth/sync and manual PeerJS links). They can only be reached through external touchpoints they visit (the GitHub Pages front door, GitHub Releases, README, community/direct announcements, and optionally the external OT web authorize page) — until they install this release once, after which Slice 4 notifies them automatically in-app.

## Goals & Non-Goals

### Goals
- **Single-source release notes (`src/release_notes.js`):** Centralize player-facing highlights and per-platform upgrade notes so the Pages front door, in-app What's New card, GitHub Release body, and shareable upgrade announcement never drift.
- **In-app Post-Upgrade "What's New" Bridge (`src/whats_new.js` + `src/ui/runtime_status.js`):**
  - Detect returning `v1.0.0–v1.2.1` Web/PWA players (preexisting save snapshotted at module load, no `lastSeenVersion`) and future version upgrades (`compareSemver(current, lastSeen) > 0`).
  - Show a non-blocking, dismissible `#whatsNewBanner` (skipped on loopback so visual/E2E suites stay deterministic) + an in-game **`📜 WHAT'S NEW`** modal card (also manually accessible from `TOOLS`) summarizing new features and nudging dual-device players to update their Android/Linux installs once to enable automatic in-app update alerts there too.
  - Brand-new players silently stamp `lastSeenVersion` with no banner.
- **GitHub Pages Front Door Upgrade Hub (`journal/index.html`, `journal/journal.css`, `scripts/build-journal.mjs`, `scripts/check-pages.mjs`):**
  - Add a visible `v{{version}}` latest-release ribbon and an upgraded `#download` hub with direct links to Web/PWA, signed Android APK, Linux AppImage, Linux `.deb`, `SHA256SUMS.txt`, release highlights, and "Upgrading from v1.0–v1.2.1" guidance.
- **Automated Release Notes & Shareable Announcement CLI (`scripts/release-notes.mjs`, `.github/workflows/release.yml`, `README.md`, `docs/sanctuary-sync.md`):**
  - `--format github` feeds structured upgrade notes directly into `.github/workflows/release.yml`.
  - `--format announce` prints a concise, copy-pasteable message for Discord/social/testers.
  - Add an "Upgrading from an earlier version" callout in `README.md` and an optional external-repo handoff note for OT's web OAuth authorize screen in `docs/sanctuary-sync.md`.

### Non-Goals
- Modifying external repositories (e.g. Optimistic Tanuki backend) directly from this repo.
- Adding lines to `src/main.js` or `src/style.css` (keep both at +0 lines).
