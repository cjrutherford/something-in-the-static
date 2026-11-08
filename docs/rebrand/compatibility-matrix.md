# Compatibility Matrix

**Rule:** identity, persistence and distribution identifiers are frozen. Only *presentation* changes. Anything in the "Frozen" column requires explicit owner approval plus a migration plan before it can move.

## A. Persistence

| Surface | Frozen value | Change allowed? | Proof required |
|---|---|---|---|
| Main save key | `AETHERIA_VPET_SAVE` | ❌ | Golden save fixture loads |
| Sanctuary key | `AETHERIA_SANCTUARY_PETS` | ❌ | Multi-pet fixture loads |
| Active slot | `AETHERIA_ACTIVE_SLOT` | ❌ | Slot index restored |
| Codex | `AETHERIA_CODEX_UNLOCKED` | ❌ | Unlock count preserved |
| Tamer profile | `AETHERIA_TAMER_PROFILE` | ❌ | Profile restored |
| Keymap | `AETHERIA_KEYMAP` | ❌ | Custom keymap restored |
| Tutorial flag | `AETHERIA_TUTORIAL_SEEN` | ❌ | Returning user is not re-tutorialised |
| Save revision | `AETHERIA_SAVE_REVISION` | ❌ | Conflict detection still works |
| Signature key | `AETHERIA_VPET_SAVE_SIG` | ❌ | Signature verifies |
| Boutique | `AETHERIA_BOUTIQUE_DATA` | ❌ | Purchases preserved |
| P2P trust | `AETHERIA_TRUSTED_PRONG_PEERS` | ❌ | Trust list preserved |
| Signature salt | `AETHERIA_SECRET_SALT_2026_NEO` | ❌ | Old saves verify |
| Save channel | `aetheria-save-coordinator` | ❌ (internal) | Multi-tab coordination works |
| Driftfall inbox | `AETHERIA_DRIFTFALL_PENDING` | ✅ additive (approved) | Old saves ignore it; scan/accept tested |
| Schema version | `2.0.0` | only via migration | Old version auto-upgrades |
| Save fields | `aetherData`, `aetherGems`, `meditateAether()` | ❌ | Round-trip test |
| Export extension | `.aether` | ❌ | Old backup imports |
| Export filename | `Aetheria_Backup_<date>.aether` | ✅ cosmetic | Old backups still import |

## B. Web / PWA

| Surface | Frozen value | Change allowed? | Proof required |
|---|---|---|---|
| Manifest `id` | `./` | ❌ | Install → update → still same app |
| Manifest `scope` | `./` | ❌ | Deep links stay in scope |
| Manifest `start_url` | `./` | ❌ | Launch lands on HUD |
| Manifest path | `public/manifest.json` | ❌ | — |
| SW cache prefix | `aetheria-vpet-` | ❌ | Offline shell survives deploy |
| Offline flag | `data-aetheria-offline` | ❌ | Offline E2E passes |
| `AETHERIA_NOTIFICATION_ACTION` | message type | ❌ | Notification tap routes to action |
| `__AETHERIA_DEBUG__` | debug global | ❌ | Harnesses still attach |
| `manifest.name` / `short_name` | display | ✅ | Readability matrix |
| `<title>` / meta description | display | ✅ | Snapshot |
| Offline page copy | display | ✅ | Snapshot |

## C. Android

| Surface | Frozen value | Change allowed? | Proof required |
|---|---|---|---|
| `applicationId` | `com.aetheria.vpet` | ❌ (owner approval) | In-place upgrade keeps data |
| Java package | `com.aetheria.vpet` / `com/aetheria/vpet/` | ❌ | Builds, plugin registers |
| `custom_url_scheme` | `com.aetheria.vpet` | ❌ | Deep link opens app |
| Capacitor plugin | `AetheriaBubble` | ❌ | Bubble posts |
| Notification channel | `aetheria_companion_bubble` | ❌ | Channel persists on upgrade |
| Shortcut id | `aetheria_active_monster_shortcut` | ❌ | Shortcut still pins |
| Small icon | `ic_stat_aetheria` | ❌ | Notification renders |
| `app_name` / `title_activity_main` | display | ✅ | Launcher label screenshot |
| Notification `channelName` | display | ✅ | Notification screenshot |
| Bubble `setLongLabel` | display | ✅ | Bubble screenshot |

## D. Desktop (Electron)

| Surface | Frozen value | Change allowed? | Proof required |
|---|---|---|---|
| `appId` | `com.aetheria.vpet.desktop` | ❌ (owner approval) | Installer upgrades in place |
| Custom scheme | `aetheria` | ❌ | Packaged bundle loads |
| Load URL | `aetheria://bundle/index.html` | ❌ | Boots |
| `app.setName()` | `Aetheria V-Pet Neo` | ⚠️ display-only **after** userData is pinned | Upgraded install sees old save |
| `userData` directory | `~/.config/Aetheria V-Pet Neo` | ❌ unless migrated | Explicit `app.setPath`; save visible after rename |
| `productName` | `Aetheria V-Pet Neo` | ✅ display | Window/taskbar label |
| `artifactName` | `Aetheria-VPet-${version}-${arch}` | ✅ packaging | Release notes |
| `homepage` | `https://aetheria.example` | ✅ placeholder | — |
| Dev email | `dev@aetheria.local` | ✅ placeholder | — |
| Widget bundle id | `AetheriaKonfabWidget` | ❌ | Widget loads |

## E. Content that is not the product name

| Item | Decision | Reason |
|---|---|---|
| `apex_aetherwyrm` | **keep** | Species ID; evolution graph depends on it |
| `Eternity Aether-Wyrm` | **keep** | Established species display name |
| `Aether Gems` | decide in R06 | In-world currency; field `aetherGems` must stay |
| `Aether Blast/Pulse/Burst/Resonance` | decide in R06 | Established skills; renaming touches combat copy only |
| `ANCIENT AETHER FORGE` | decide in R06 | Lore location |
| `AETHER-CAST // LIVE` | decide in R02/R06 | HUD rail label |
| `Aether-Codex` / `AETHER-CODEX` | propose **Signal Codex** | Brand-facing UI label |
| Default companion name `Aetheria` | **keep stored; change new-save default only** | User-authored data |

## F. Verification gates per surface

| Gate | Command | Blocks |
|---|---|---|
| Policy | `npm run lint` | R02–R07 |
| Unit | `npm test` | R02–R07 |
| Smoke | `npm run smoke` | R02–R07 |
| E2E | `npm run e2e` | R04–R07 |
| PWA install/offline | `npm run pwa:check` | R04 |
| Save cycle | `npm run save:cycle` | R02, R05, R07 |
| Visual | `npm run visual` | R03–R07 |
| Canvas | `npm run canvas:visual` | R03–R07 |
| Device matrix | `npm run device:matrix` | R04, R05 |
| Release audit | `npm run audit:release` | R05, R07 |
