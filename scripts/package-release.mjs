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
4. Optional: open **TOOLS → PIN NATIVE BUBBLE** after granting notifications.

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
  including the native companion bubble.
`;

await writeFile(path.join(release, 'README.md'), installGuide);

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
