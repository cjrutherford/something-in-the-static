# Carry a sanctuary between devices

On your first visit, choose **Start a new sanctuary** to raise an egg only on this device, or **Sign in with Optimistic Tanuki** to play across devices. Signing in brings back your account save before any egg is created. An empty account starts with a new egg. If the connection fails, retry or start locally.

Existing local saves open as usual. You can connect later through **Tools → Sanctuary Sync**. When both the account and device already have different saves, compare the companions, bond levels, battles, egg warmth, supplies, discoveries and dates. Choose **Use account save** or **Keep this device’s save**. Choosing a save replaces the whole sanctuary. Supplies and evolutions are never combined.

The game checks for changes on return and after play. **Sync now** checks immediately. A download reloads the sanctuary, so finish active expeditions first. After a conflict, **Recovery copy** lets you swap the current and displaced saves. OT stores one recovery copy per account. Resolving a later conflict replaces it. Keep a separate exported backup for long-term history.

Sign out before sharing a device. Signing out keeps its playable local save. Web sessions last for the browser tab session. Android protects its session with Android Keystore. Desktop uses Electron safeStorage and falls back to memory if secure storage is unavailable. A device with no network can disconnect locally without confirming revocation.

## What moves

- Up to four companions, the active slot, inventories, care and stage history, bonds, friends, finds, milestones, drills, quests and seasonal records
- Discoveries, pending Driftfall, sitter visits, boutique unlocks and selections
- Tutorial status, button bindings, effects, music, track and haptics

Notification schedules, permissions, peer trust, developer controls and account credentials stay on the device. Live dungeon scenes stay in memory until the run finishes.

## OT deployment

Deploy the corresponding Optimistic Tanuki changes before distributing the game. The required services are authentication, gateway and sanctuary-sync, with PostgreSQL database `ot_sanctuary_sync`. Include it in any explicit `ADDITIONAL_DBS` override. The service applies its bundled TypeORM migration on startup. Enable all three services in any restricted gateway composition. Keep the internal Nest TCP port 3031 private.

Authentication uses OT’s existing `OT_OAUTH_ED25519_PRIVATE_KEY` signing configuration. The public client `something-in-the-static` uses authorization code with S256 PKCE. The issuer is `https://optimistic-tanuki.com`. The gateway serves `/api/oauth/authorize`, `/token`, `/revoke` and `/sanctuary` under the OAuth prefix. The registered return addresses are

- `https://cjrutherford.github.io/something-in-the-static/play.html`
- `com.aetheria.vpet://auth/callback` for Android and installed desktop packages

For development only, add exact comma-separated web return URLs such as `http://localhost:5173/` to `OT_OAUTH_SANCTUARY_EXTRA_REDIRECTS` on both authentication and gateway. The game always contacts the OT origin above. Use an isolated test issuer by substituting that origin in a local test build and its native browser allowlist. Never put a client secret in the game.

The game sends a bearer token without cookies. GET returns the authenticated account ID, revision, update time, snapshot and recovery. PUT carries a base revision and schema 1 snapshot, with either `preserveCurrent: true` to retain the old remote save or `recovery` to retain a displaced local copy. A stale revision returns HTTP 409 and triggers another comparison. Each snapshot has a 256 KiB limit.

### Optional release notice on the authorize page

Returning players on older installed Android or Linux builds (`v1.0.0–v1.2.1`) do not yet have in-app update notifications, but still visit Optimistic Tanuki’s `/api/oauth/authorize` web page when connecting or refreshing Sanctuary Sync. As an optional enhancement in the external Optimistic Tanuki repository, the authorize screen can display a small, non-blocking footer notice when `client_id=something-in-the-static` linking players to the [GitHub Pages Upgrade Hub](https://cjrutherford.github.io/something-in-the-static/#download) or [latest GitHub Release](https://github.com/cjrutherford/something-in-the-static/releases/latest). Keep any such notice strictly informational — never delay or block the OAuth redirect, never require additional scopes, and omit cleanly if unavailable.

## Verification

Run `node --test tests/sanctuary_sync.test.js` in the game. In OT, run the authentication OAuth, gateway sanctuary controller and CORS specs, then `pnpm nx run sanctuary-sync:test --runInBand` with `SANCTUARY_SYNC_TEST_DATABASE_URL` pointing to a disposable migrated PostgreSQL database for the database tests.

For the live release check, sign in on two devices, warm the egg on one, and return on the other. Disconnect both, make different changes, then reconnect in sequence. Verify the second device offers both saves and the unchosen one can be restored. Finally sign out, play locally, and confirm the account save stays unchanged.
