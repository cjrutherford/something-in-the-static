# R02–R05 Implementation Report

**Executed:** 2026-11-08
**Scope:** display rebrand only — product name, in-world vocabulary, web/PWA, desktop and Android labels
**Verdict:** implemented and verified; every frozen identifier is unchanged.

---

## Decisions applied

| Decision | Value |
|---|---|
| Canonical name | **Something in the Static** |
| Short label | **In the Static** |
| New-save companion default | **Nova** |
| In-world term | **Signal** (Signal Gems, Signal Blast, Signal Pulse, Signal Burst, Signal Resonance, Ancient Signal Forge) |
| Encyclopedia label | **Signal Codex** |
| Existing companion names | preserved verbatim |

---

## What changed

### New central module

`src/brand.js` holds product copy, world terms, UI labels, the new-save default and music titles. It is frozen (`Object.freeze`) so a call site cannot mutate shared copy. Reverting this module and its imports reverts the presentation.

### Display surfaces

| Surface | New value |
|---|---|
| Document title / meta / noscript | Something in the Static |
| HUD brand | `SOMETHING IN THE STATIC` / `MONSTER V-PET` |
| Screen-reader H1 | Something in the Static |
| Canvas aria-label | Something in the Static habitat canvas |
| Tutorial, widget hub, codex lore | new name and Static vocabulary |
| Codex UI | `SIGNAL CODEX ENCYCLOPEDIA`, `Signal Codex Encyclopedia` |
| HUD rail | `STATIC-CAST // LIVE` |
| Currency / skills / forge | Signal Gems, Signal Blast/Pulse/Burst/Resonance, Ancient Signal Forge |
| Widget tag | `SIGNAL-DIGIVICE // NEO` |
| Music track 0 | `STATIC DAWN` |
| PWA manifest | name `Something in the Static`, short_name `In the Static` |
| Service-worker offline shell | new name and heading |
| Electron | window/product name `Something in the Static`, new artifact prefix |
| Capacitor / Android | `appName`, `app_name`, activity title, notification channel display name |
| Backup filename | `SomethingInTheStatic_Backup_YYYY-MM-DD.aether` |
| Release artifacts | `SomethingInTheStatic-1.0.0-*` |

### Compatibility hardening

- **Electron `userData` is pinned** to `~/.config/Aetheria V-Pet Neo` before the name changes. Verified by launching the AppImage: it loaded the existing save and the companion still had its original name.
- `sanitizePetRecord` keeps any stored name; only a missing name falls back to `Nova`.
- Old `.aether` backups still import; the filename prefix is cosmetic.

---

## Frozen and verified unchanged

| Identifier | Value |
|---|---|
| Save keys | `AETHERIA_VPET_SAVE`, `AETHERIA_SANCTUARY_PETS`, `AETHERIA_ACTIVE_SLOT`, `AETHERIA_CODEX_UNLOCKED`, `AETHERIA_TAMER_PROFILE`, `AETHERIA_KEYMAP`, `AETHERIA_TUTORIAL_SEEN`, `AETHERIA_SAVE_REVISION`, `AETHERIA_VPET_SAVE_SIG`, `AETHERIA_BOUTIQUE_DATA`, `AETHERIA_TRUSTED_PRONG_PEERS` |
| Save salt | `AETHERIA_SECRET_SALT_2026_NEO` |
| Save schema | version `2.0.0`, `aetherData`, `aetherGems`, `meditateAether` |
| PWA identity | manifest `id`/`scope`/`start_url` = `./` |
| SW cache | `aetheria-vpet-` |
| Android | `applicationId com.aetheria.vpet`, package path, `custom_url_scheme` |
| Capacitor | plugin `AetheriaBubble`, channel `aetheria_companion_bubble`, shortcut `aetheria_active_monster_shortcut`, icon `ic_stat_aetheria` |
| Desktop | `appId com.aetheria.vpet.desktop`, scheme `aetheria://` |
| Species | `apex_aetherwyrm` / `Eternity Aether-Wyrm` |
| Widget | `AetheriaKonfabWidget` |
| Combat | 7 elements; DRAGON remains a secondary label with no type-table entry |

Regression coverage: `tests/brand.test.js`, `tests/rebrand_compat.test.js`.

---

## Verification

| Gate | Result |
|---|---|
| `node scripts/lint.mjs` | pass, 46 source files |
| `node --test tests/*.test.js` | **156 / 156** |
| `node scripts/smoke.mjs` | pass |
| `node scripts/e2e.mjs` | 0 failures, 0 runtime exceptions |
| `node scripts/pwa-check.mjs` | pass |
| `BASE_PATH=/aetheria-test/ node scripts/pwa-check.mjs` | pass |
| `node scripts/soak.mjs` | pass, +0.50 MiB heap, 0 errors |
| `node scripts/visual.mjs` | 4 / 4 |
| `node scripts/canvas-visual.mjs` | pass |
| `node scripts/device-matrix.mjs` | 9 / 9 viewports, 89 / 89 checks |
| `node scripts/save-cycle.mjs` | 0 failures |

### Responsive title check

| Viewport | Title overflow | Page overflow |
|---|---|---|
| 1280×900 | 0 | 0 |
| 768×1024 | 0 | 0 |
| 390×844 | 0 | 0 |
| 320×568 | 0 | 0 |

Evidence frames: `/tmp/opencode/rebrand-{desktop,tablet,phone,narrow}.png` and `/tmp/opencode/desktop_rebrand.png`.

### Desktop package proof

- AppImage boots at `aetheria://bundle/index.html`; window title is `Something in the Static`.
- `userData` resolves to `~/.config/Aetheria V-Pet Neo`; no new empty profile is created.
- The launched build showed the pre-existing save (`Aetheria`, 97% warmth) — branding changed, data did not.

### Android package proof

```
package: name='com.aetheria.vpet' versionCode='1' versionName='1.0.0'
application-label:'Something in the Static'
```

The app id is unchanged, so `adb install -r` upgrades over the previous build.

### Artifacts

| Artifact | Size | SHA-256 |
|---|---:|---|
| `release/android/SomethingInTheStatic-1.0.0-debug.apk` | 4,902,101 B | `c05205daf3adca4abd4b2578a5ce78c8db10844403ed2df1a869f781a9943dc4` |
| `release/desktop/SomethingInTheStatic-1.0.0-x86_64.AppImage` | 125,955,674 B | `4888d018300942417e74cf121111a90a337e27a2797d56dc6482cbeaab8a1bf9` |
| `release/desktop/SomethingInTheStatic-1.0.0-amd64.deb` | 101,369,536 B | `dc14858e0e59c1fbba6ff3ae4b74a6a9e1a8d6f764a58df48f8d5f6a441589a6` |

Checksums are also in `release/SHA256SUMS.txt`.

---

## Not done in this slice

| Item | Why |
|---|---|
| R03 icon/art pilot | Bundled icons are still the exploratory masters; swapping production art needs a design sign-off and a real-size readability pass. |
| R06 narrative integration | Requires the three competing egg-origin explanations and discoverable lore placement. |
| R07 acceptance release | Needs a checked-in legacy save fixture and an upgrade/rollback rehearsal across all three clients. |
| C00–C08 augmentation | Roster, lineage, dungeon and season work is a separate approval track; 113 forms stay frozen meanwhile. |
| Store packaging | Signing, iOS, Windows/macOS and store listings remain open. |

---

## Distribution note

The Android test build is served through the existing Tailscale Funnel at:

```text
https://nirvana.tail5a4a0.ts.net/SomethingInTheStatic-1.0.0-debug.apk
```

The download was verified end-to-end over HTTPS; the served SHA-256 matches the release artifact.
