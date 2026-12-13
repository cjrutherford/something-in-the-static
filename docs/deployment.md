# Deployment

Something in the Static is a static single-page app. There is no backend, database, or server
runtime to operate. Saves live in browser `localStorage` and can be exported or
imported as `.aether` files from **SYSTEM → Export/Restore**.

## Requirements

- Node.js **22+** to build.
- Any static host that serves files over HTTPS.
- A host that lets you set cache headers for `index.html` and `/sw.js`.

## Build

Root hosting:

```bash
npm ci
npm run build
# publish dist/
```

Subpath hosting (for example a GitHub Pages project site):

```bash
BASE_PATH=/something-in-the-static/ npm run build
# publish dist/ at https://example.com/something-in-the-static/
```

`BASE_PATH` is normalized and must end with `/`. The build rewrites Vite assets,
the manifest links, the boot guard, and icon URLs. The service worker derives its
own scope from where it is served, so the same `sw.js` works at `/` and at a
subpath.

## GitHub Releases

Run **Actions → Release → Run workflow** against main to rehearse packaging. Download the `release-downloads` artifact from that run. Manual runs include an unsigned release APK and leave the public Releases list unchanged.

To ship a version, align the version in the npm manifest, lockfile and Android Gradle configuration. Increment the Android version code for updates. Sign a matching tag with the release SSH key and push it after the commit lands on main.

```bash
keys="$HOME/.local/share/something-in-the-static/signing"
git -c gpg.format=ssh -c user.signingkey="$keys/release" tag -s v1.0.0 -m "Something in the Static 1.0.0"
git push origin refs/tags/v1.0.0
```

Actions checks the tag against `release-keys/allowed_signers`. After the builds pass, an isolated job gets the PKCS12 keystore (alias `static`) and password from the `android-release` environment. Restrict that environment to tags matching `v*`. Keep encrypted offline backups of the signing directory. Android updates require the same signing identity. To restore those environment secrets from a backup, run the following from this checkout.

```bash
base64 -w0 "$keys/android.p12" | gh secret set ANDROID_KEYSTORE_BASE64 --env android-release
gh secret set ANDROID_KEYSTORE_PASSWORD --env android-release < "$keys/android.pass"
```

The job verifies alignment, package, version, non-debuggable status and the certificate fingerprint in `release-keys/android.sha256`. Only the publishing job can write releases. Download the web ZIP, signed APK, unsigned Linux AppImage and Debian package alongside `SHA256SUMS.txt` and run `sha256sum --check SHA256SUMS.txt`.

## GitHub Pages

[Read the field journal](https://cjrutherford.github.io/something-in-the-static/) or [play directly](https://cjrutherford.github.io/something-in-the-static/play.html). This browser origin has separate storage from the tailnet site. Use **System → Export/Restore** to move a companion across.

Run `BASE_PATH=/something-in-the-static/ npm run build:pages` to build the illustrated journal at the site root and the game at `play.html`. The Pages manifest keeps the existing app ID and opens the game. Legacy game query links forward to the same save. The service worker caches the game for offline use. Other builds still launch the game at the root.

`.github/workflows/pages.yml` builds and deploys the app. By default it uses
`/<repository-name>/`, which is correct for project sites.

- Set the repository variable `BASE_PATH` to `/` for a custom domain at the root.
- Set it to another path if the site is mounted elsewhere.
- Do not enable the old "Deploy from a branch" source; the workflow publishes the
  artifact directly.

GitHub Pages does **not** let you configure custom response headers. The app
still works, but CSP, `X-Content-Type-Options`, and `Referrer-Policy` are only
present when the host supports them (Netlify, Vercel, nginx, Caddy, Cloudflare).
If you need those headers on Pages, put Cloudflare or another proxy in front.

## Netlify

- Build command: `npm run build`
- Publish directory: `dist`
- Subpath: set `BASE_PATH=/your-path/` in the site environment.

`public/_headers` is copied to `dist/_headers` and Netlify applies it
automatically. It provides:

- a strict `script-src 'self'` CSP (the app has no inline scripts),
- `style-src 'self' 'unsafe-inline'` (runtime HUD style attributes),
- `X-Content-Type-Options: nosniff`,
- `X-Frame-Options: DENY` and `frame-ancestors 'none'`,
- `Referrer-Policy: no-referrer`,
- a restrictive `Permissions-Policy`,
- immutable caching for `/assets/*` and revalidation for `/sw.js` and
  `/index.html`.

## Vercel

`vercel.json` sets the build command, output directory, CSP, security headers,
and cache policy. Import the repository and deploy; no dashboard configuration
is required.

For a subpath, set `BASE_PATH` in the project environment variables.

## Docker / nginx

```bash
docker build -t aetheria .
docker run --rm -p 8080:80 aetheria
```

Subpath build:

```bash
docker build --build-arg BASE_PATH=/aetheria/ -t aetheria .
```

`deploy/nginx.conf` provides the SPA fallback, security headers, immutable
asset caching, and no-cache rules for the shell and worker. If you mount the app
under a subpath, also configure the reverse proxy to forward the prefix
unchanged, or rebuild the image with the matching `BASE_PATH`.

## Cache policy

| Path | Policy | Why |
| --- | --- | --- |
| `/assets/*` | `public, max-age=31536000, immutable` | Vite filenames are content-hashed. |
| `/sw.js` | `no-cache` | The browser must see a new worker promptly. |
| `/index.html`, `/` | `no-cache` | New deploys appear on the next navigation. |
| Manifest, icons | default revalidation | They are small and change rarely. |

The service worker uses network-first navigation and stale-while-revalidate for
static assets. Install precaches the shell and the hashed assets discovered from
`index.html`.

## Verify a deployment

```bash
npm run pwa:check             # root hosting, online + offline + fallback
npm run pwa:check:subpath     # same checks under /aetheria-test/
npm run verify:deploy         # both, then restore a root dist/
```

The checks build the app, serve it from a temporary local server, drive headless
Chrome, and verify:

- the app boots online,
- the manifest and icons resolve,
- the service worker activates and controls the page,
- the cache contains the shell and hashed assets,
- a new deploy marker is picked up on reload,
- the app boots with the network disabled,
- an uncached navigation returns the branded offline page.

## Known hosting caveats

- **`localStorage` is origin-bound.** Moving between `localhost`, a LAN IP, and a
  production origin creates a separate save surface. Use export/import to move a
  companion between origins.
- **Cross-tab writes use a conflict guard.** A tab that sees a newer save
  revision pauses writes and offers a reload; it never overwrites the newer
  record. One tab is still the safe writer, and the guard is not a transactional
  merge.
- **PeerJS uses the public broker.** Strict NAT or firewall environments may need
  a relay/TURN deployment; that is not configured here.
- **Android ships via GitHub Releases. iOS packaging is pending.** See
  [`native-status.md`](native-status.md).
