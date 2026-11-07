# Phase 6 / Objective 3 — Deployment and Portability Honesty

## Problems found

1. **Subpath hosting was broken.** `vite.config.js` had no `base`, the manifest
   used `start_url: "/"`, `scope: "/"`, and root-absolute icons, and `sw.js`
   hardcoded `/`, `/index.html`, `/assets/`, and `/sw.js`. A GitHub Pages
   project site at `/agy-digipet/` requested `/assets/...` and failed to boot.
2. **No deployment recipe.** The README had a quick start but no GitHub Pages,
   Netlify, Vercel, Docker, cache-header, or CSP guidance.
3. **No security headers.** There was no CSP, `X-Content-Type-Options`,
   `Referrer-Policy`, or `Permissions-Policy`.
4. **The Node requirement disagreed with itself.** README said 20+, `engines`
   and CI used 22.
5. **The native claim was ahead of the code.** `capacitor.config.json` and an
   Android Kotlin helper existed, but there was no `android/` or `ios/` project,
   no Capacitor dependency, and no native CI build.

## Changes

### Base-aware web build

- `vite.config.js` reads `BASE_PATH` (default `/`) and normalizes it to a
  trailing slash.
- Build with `BASE_PATH=/agy-digipet/ npm run build` for a project site.
- Vite rebases the module, stylesheet, manifest link, icons, and boot guard.
- `public/manifest.json` now uses `id: "./"`, `start_url: "./"`, `scope: "./"`,
  relative icons, and relative shortcut URLs. The same manifest resolves
  correctly at `/` and `/agy-digipet/`.
- `public/sw.js` derives `BASE_PATH` from its own URL, builds all shell and
  asset paths from that base, scopes navigation caching to the base index, and
  opens notification actions at the base path. Cache version bumped to `v6`.
- `src/main.js` registers `${import.meta.env.BASE_URL}sw.js` with that scope.
- The early boot guard moved from an inline script to `public/boot-guard.js`, so
  production can use `script-src 'self'` without `unsafe-inline`.

### Deployment recipes and headers

- `docs/deployment.md`: root/subpath builds, GitHub Pages, Netlify, Vercel,
  Docker/nginx, cache policy, verification commands, and hosting caveats.
- `.github/workflows/pages.yml`: builds with the repository base path and
  deploys the Pages artifact. `BASE_PATH` can be overridden with a repository
  variable for a custom domain.
- `public/_headers`: Netlify headers with a strict CSP, `nosniff`, frame
  denial, `Referrer-Policy`, restrictive permissions, immutable asset caching,
  and no-cache for the shell and worker.
- `vercel.json`: equivalent build, header, and cache configuration.
- `deploy/nginx.conf` and `deploy/Dockerfile`: container-ready static hosting.
- `.github/workflows/ci.yml` now runs the subpath PWA check too.

### Verification tooling

`scripts/pwa-check.mjs` accepts `BASE_PATH` and serves the build under that
prefix. It validates the scoped service worker, base-prefixed cache entries,
manifest URLs, root and subpath online boot, offline boot, and the 503 fallback.

New package scripts:

```bash
npm run pwa:check            # root
npm run pwa:check:subpath    # /aetheria-test/
npm run verify:deploy        # both, then restore a root dist/
```

The release linter now fails if:

- `index.html` contains an inline script,
- `sw.js` hardcodes a shell or asset path,
- `manifest.json` uses root-absolute URLs,
- `vite.config.js` loses `BASE_PATH` support,
- the CSP allows `script-src 'unsafe-inline'`,
- a deployment artifact is missing.

### Native packaging honesty

- `docs/native-status.md` states plainly that the PWA is the supported install
  path and the Capacitor/Kotlin files are an unconnected, experimental
  reference.
- `android-bubble/README.md` repeats that the helper is not packaged.
- The widget hub copy no longer claims a shipped Android 11+ bubble or a
  configured `BubbleMetadata` integration.
- The manifest description no longer claims an Android floating bubble.

### Node version

README, CI, and `engines` now all say **Node 22+**.

## Evidence

### Subpath boot

![Subpath deployment before and after](/tmp/opencode/compare/phase6_objective3_subpath.png)

Seeded build: `BASE_PATH=/aetheria-test/`, served as a project-site directory.

| Measurement | Before | After |
| --- | --- | --- |
| App boots at `/aetheria-test/` | **No** | **Yes** |
| Failed requests | 3 (JS, CSS, favicon 404) | **0** |
| Manifest start/scope | `/` | **`./`** |
| Service worker scope | `/` | **`/aetheria-test/`** |
| Cache asset path | `/assets/*` | **`/aetheria-test/assets/*`** |
| Offline boot | Not reachable | **Pass** |
| Branded 503 fallback | Not reachable | **Pass** |

### PWA checks

| Check | Root | Subpath |
| --- | ---: | ---: |
| Manifest, icons, shortcuts | Pass | Pass |
| Worker active and controlling | Pass | Pass |
| Shell + hashed assets precached | Pass | Pass |
| Network-first deploy pickup | Pass | Pass |
| Offline boot | Pass | Pass |
| 503 offline fallback | Pass | Pass |
| **Total** | **14/14** | **14/14** |

### CSP smoke

The built app was served with the `_headers` CSP and security headers:

- app booted, 12 HUD children mounted,
- service worker activated,
- manifest loaded,
- **0 CSP violations**,
- **0 failed responses**.

### App gates

- `node scripts/lint.mjs` — pass
- `node --test tests/*.test.js` — **100/100**
- `node scripts/e2e.mjs` — 0 failures, 0 runtime exceptions
- `node scripts/smoke.mjs` — pass
- root PWA check — **14/14**
- subpath PWA check — **14/14**

## Remaining deployment caveats

- GitHub Pages cannot set custom response headers. Use Netlify, Vercel, nginx,
  or a proxy if the CSP and security headers are required.
- `localStorage` is origin-bound; moving origins requires export/import.
- Tabs use a save-revision conflict guard: a stale tab pauses writes and offers a reload. One writer is still the safe model.
- PeerJS still uses the public broker; strict NAT may need a relay/TURN.
- Native Android/iOS shells remain experimental and outside CI.
