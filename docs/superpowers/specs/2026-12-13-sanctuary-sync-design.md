# Optional sanctuary sync

Local play works without an account. From System or Tools, a player can connect their Optimistic Tanuki account in the browser. Use the Statocyst authorization code flow with S256 PKCE, fresh state, single-use callbacks, rotating refresh tokens and revocation. The game has its own public client and audience, `something-in-the-static`. Web returns to `https://cjrutherford.github.io/something-in-the-static/play.html`, Android and desktop to `com.aetheria.vpet://auth/callback`. Access tokens stay in memory. Refresh tokens use session storage on web and platform-protected storage on native clients. No client secret ships in the game.

## Save boundary

A single versioned snapshot contains up to four companions, selected slot, codex, pending Driftfall, sitter history, boutique and portable preferences. Companion records include inventory, evolution, milestones, bonds, journal and seasonal progress. Device permissions, peer trust, developer switches, credentials and notification schedules stay local. An active dungeon is a live scene. Defer replacement during a run. Synchronize durable results once it ends.

## Account and conflicts

The gateway verifies the OT access token and derives the owner. A dedicated sanctuary-sync service stores one current revision and the most recent displaced snapshot per OT subject in PostgreSQL. Compare the expected revision atomically on writes. No client can supply an owner. A stale write leaves the remote record untouched and returns HTTP 409.

On connection and return, fetch before sending. Compare both copies against the last common snapshot. Upload a changed local copy if the remote revision matches. Apply newer remote data only when local progress is unchanged. On divergent saves or linking an existing account to different local data, show both with companion names, progress and dates. The player chooses. Keep the unchosen version in recovery, including when restoring the previous copy. Never merge spent inventory or silently overwrite progress by clock time. A sign-out disconnects sync and retains the playable local sanctuary.

## Acceptance

Verify OAuth isolation and PKCE, token rotation, actor isolation, initial upload, restore on a second device, offline edits, competing writes, both conflict choices, recovery, malformed data, expiry and sign-out. Check supported native launch routes and report missing live-provider or device evidence separately. Production rollout is a separate operation.
