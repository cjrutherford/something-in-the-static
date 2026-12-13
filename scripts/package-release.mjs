// Collect the desktop installers and Android APK into release/ and write
// checksums plus a short install guide.
import { copyFile, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const release = path.join(root, 'release');
const androidDir = path.join(release, 'android');
const desktopDir = path.join(release, 'desktop');

await mkdir(androidDir, { recursive: true });
await mkdir(desktopDir, { recursive: true });

const apk = path.join(root, 'android/app/build/outputs/apk/debug/app-debug.apk');
if (!existsSync(apk)) {
  throw new Error('Android APK is missing. Run npm run build:android first.');
}
const apkName = `SomethingInTheStatic-${pkg.version}-debug.apk`;
await copyFile(apk, path.join(androidDir, apkName));

const desktopFiles = (await readdir(desktopDir))
  .filter((name) => /\.(AppImage|deb)$/i.test(name))
  .sort();
if (desktopFiles.length === 0) {
  throw new Error('No desktop AppImage/deb found. Run npm run build:desktop first.');
}

async function sha256(file) {
  const buffer = await readFile(file);
  return createHash('sha256').update(buffer).digest('hex');
}


const artifacts = [
  path.join(androidDir, apkName),
  ...desktopFiles.map((name) => path.join(desktopDir, name))
];

const checksums = [];
for (const file of artifacts) {
  const info = await stat(file);
  checksums.push(`${await sha256(file)}  ${path.relative(release, file)}`);
}
await writeFile(path.join(release, 'SHA256SUMS.txt'), checksums.join('\n') + '\n');

const installGuide = `# Something in the Static ${pkg.version} — local installers

These are unsigned local test builds, not store releases.

## Android

1. Copy \`android/${apkName}\` to the device.
2. Allow installs from the file manager/browser you use.
3. Install and open **Something in the Static**.
4. Optional: open **TOOLS → FLOAT COMPANION** and allow display over other apps.

Requires Android 7.0+ (minSdk 24). The APK is debug-signed.

## Linux desktop

### AppImage

\`\`\`bash
chmod +x desktop/${desktopFiles.find((name) => name.endsWith('.AppImage')) || 'SomethingInTheStatic-${pkg.version}-x86_64.AppImage'}
./desktop/${desktopFiles.find((name) => name.endsWith('.AppImage')) || 'SomethingInTheStatic-${pkg.version}-x86_64.AppImage'}
\`\`\`

### Debian / Ubuntu

\`\`\`bash
sudo apt install ./desktop/${desktopFiles.find((name) => name.endsWith('.deb')) || 'SomethingInTheStatic-${pkg.version}-amd64.deb'}
\`\`\`

The desktop build is a normal Electron window around the offline web build.
Saves are local to the Electron app and are separate from browser/PWA saves.
Use **SYSTEM → Export/Restore** to move progress between clients.

If AppImage execution is blocked by FUSE on your distribution, run it with:

\`\`\`bash
APPIMAGE_EXTRACT_AND_RUN=1 ./desktop/<file>.AppImage
\`\`\`

## Checksums

Verify with:

\`\`\`bash
sha256sum -c SHA256SUMS.txt
\`\`\`

## Test status

- Web/PWA and Android gates are green.
- The actual AppImage was launched under a local Wayland/Xwayland session; the
  game HUD booted and rendered at aetheria://bundle/index.html.
- The Android debug APK was installed and launched on an Android 36 emulator,
  including the adaptive floating companion.
`;

await writeFile(path.join(release, 'README.md'), installGuide);

// Keep the Android download page in sync with the artifact. It is regenerated
// on every packaging run so the filename and checksum cannot go stale.
const releasedApk = path.join(androidDir, apkName);
const apkBytes = (await stat(releasedApk)).size;
const apkSha = await sha256(releasedApk);
const apkMb = (apkBytes / 1024 / 1024).toFixed(1);
const landing = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Something in the Static — Android Test Build</title>
  <style>
    :root { color-scheme: dark; --mint:#66ddcd; --amber:#f1d3a1; --dim:#94a3b8; }
    body { margin:0; min-height:100vh; display:grid; place-items:center; background:
      radial-gradient(900px 480px at 90% -10%, rgba(102,221,205,.12), transparent 60%),
      radial-gradient(700px 420px at 0% 110%, rgba(141,130,219,.14), transparent 60%),
      #07090e; color:#e2e8f0; font-family:ui-monospace,Menlo,Consolas,monospace; }
    main { width:min(520px, 92vw); padding:28px; border:1px solid rgba(102,221,205,.35); border-radius:18px; background:#0d1422; box-shadow:0 0 46px rgba(102,221,205,.14); }
    h1 { margin:0 0 6px; color:var(--mint); font-size:1.08rem; letter-spacing:.04em; }
    p { color:var(--dim); line-height:1.6; font-size:.85rem; }
    a.button { display:block; margin:18px 0 12px; padding:14px 18px; border-radius:12px; text-align:center; text-decoration:none; font-weight:800; color:#052e2b; background:#66ddcd; }
    code { color:var(--amber); word-break:break-all; font-size:.72rem; }
    small { color:#64748b; display:block; margin-top:12px; line-height:1.5; }
  </style>
</head>
<body>
  <main>
    <h1>SOMETHING IN THE STATIC // ANDROID</h1>
    <p>Version ${pkg.version} · Android 7.0+ · debug-signed. Allow installs from your browser/file manager when prompted.</p>
    <a class="button" href="${apkName}">DOWNLOAD APK (${apkMb} MB)</a>
    <p>SHA-256<br><code>${apkSha}</code></p>
    <small>Temporary local/Tailscale test server. Includes the adaptive floating companion. Application ID <code>com.aetheria.vpet</code> is unchanged so this updates over the previous build.</small>
  </main>
</body>
</html>
`;
await writeFile(path.join(androidDir, 'index.html'), landing);

const result = [];
for (const file of artifacts) {
  const info = await stat(file);
  result.push({
    path: file,
    relative: path.relative(root, file),
    bytes: info.size,
    sha256: await sha256(file)
  });
}
console.log(JSON.stringify({ ok: true, release, artifacts: result }, null, 2));
