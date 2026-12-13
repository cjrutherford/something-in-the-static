// Release policy audit for the web/PWA/native release candidate.
//
// This is a dependency-free metadata/artifact check. It complements the unit,
// browser, PWA and Android build gates; it does not replace them.
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const failures = [];
const checks = [];
const notes = [];

function pass(name, detail = {}) {
  checks.push({ name, ok: true, detail });
}

function fail(name, error) {
  checks.push({ name, ok: false, error });
  failures.push(`${name}: ${error}`);
}

async function read(file) {
  return readFile(path.join(root, file), 'utf8');
}

function expect(name, condition, error, detail = {}) {
  if (condition) pass(name, detail);
  else fail(name, error);
}

async function main() {
  const pkg = JSON.parse(await read('package.json'));
  const lock = JSON.parse(await read('package-lock.json'));
  const capacitor = JSON.parse(await read('capacitor.config.json'));
  const gradle = await read('android/app/build.gradle');
  const manifest = await read('android/app/src/main/AndroidManifest.xml');
  const mainActivity = await read('android/app/src/main/java/com/aetheria/vpet/MainActivity.java');
  const pluginPath = 'android/app/src/main/java/com/aetheria/vpet/AetheriaBubblePlugin.java';
  const plugin = await read(pluginPath);
  const headers = await read('public/_headers');
  const sw = await read('public/sw.js');
  const webManifest = await read('public/manifest.json');

  expect('release-version', /^\d+\.\d+\.\d+$/.test(pkg.version), `Invalid package version ${pkg.version}`);
  expect('lock-version', lock.version === pkg.version && lock.packages?.['']?.version === pkg.version,
    'package-lock version does not match package.json');
  expect('node-engine', /(?:>=|\^)22/.test(pkg.engines?.node || ''),
    `engine ${pkg.engines?.node || 'missing'} does not require Node 22`);
  expect('android-version', /versionName\s+"([^"]+)"/.exec(gradle)?.[1] === pkg.version,
    'Android versionName does not match package.json');
  expect('capacitor-app-id', capacitor.appId === 'com.aetheria.vpet',
    `appId ${capacitor.appId} does not match com.aetheria.vpet`);
  expect('capacitor-webdir', capacitor.webDir === 'dist', 'webDir is not dist');
  expect('android-namespace', /namespace\s*=\s*"com\.aetheria\.vpet"/.test(gradle),
    'Android namespace does not match the Capacitor appId');
  expect('bubble-plugin-registered', mainActivity.includes('registerPlugin(AetheriaBubblePlugin.class)'),
    'MainActivity does not register AetheriaBubblePlugin');
  expect('bubble-plugin-source', plugin.includes('@CapacitorPlugin(name = "AetheriaBubble")'),
    'AetheriaBubblePlugin annotation is missing');
  expect('notification-permission', manifest.includes('android.permission.POST_NOTIFICATIONS'),
    'POST_NOTIFICATIONS is missing from AndroidManifest.xml');
  expect('notification-icon', existsSync(path.join(root, 'android/app/src/main/res/drawable/ic_stat_aetheria.xml')),
    'notification icon drawable is missing');
  expect('bubble-config', capacitor.plugins?.AetheriaBubble?.enabled === true,
    'AetheriaBubble plugin config is not enabled');
  expect('csp-self', /script-src 'self'/.test(headers) && !/script-src[^;\n]*'unsafe-inline'/.test(headers),
    'CSP does not enforce script-src self without unsafe-inline');
  expect('sw-version', /CACHE_VERSION\s*=\s*'v\d+'/.test(sw), 'service worker cache version is missing');
  expect('manifest-relative', !/"\/(?!\/)/.test(webManifest), 'manifest.json contains root-absolute URLs');

  const required = [
    'README.md',
    'docs/deployment.md',
    'docs/native-status.md',
    'docs/release-audit.md',
    'docs/phase6-final-gaps.md',
    'deploy/Dockerfile',
    'deploy/nginx.conf',
    'public/_headers',
    'vercel.json',
    '.github/workflows/ci.yml',
    '.github/workflows/pages.yml',
    '.github/workflows/android.yml',
    'android/app/src/main/AndroidManifest.xml',
    'android/app/build.gradle',
    'android/gradlew'
  ];
  for (const file of required) {
    if (!existsSync(path.join(root, file))) fail('required-artifacts', `missing ${file}`);
  }
  if (!failures.some((failure) => failure.startsWith('required-artifacts'))) {
    pass('required-artifacts', { count: required.length });
  }

  expect('web-build', existsSync(path.join(root, 'dist/index.html')), 'dist/index.html is missing; run npm run build');
  const apkPath = path.join(root, 'android/app/build/outputs/apk/debug/app-debug.apk');
  if (!existsSync(apkPath)) {
    fail('android-apk', 'debug APK is missing; run the Android build');
  } else {
    const info = await stat(apkPath);
    const digest = createHash('sha256').update(await readFile(apkPath)).digest('hex');
    const metadataPath = path.join(root, 'android/app/build/outputs/apk/debug/output-metadata.json');
    let metadata = null;
    if (existsSync(metadataPath)) {
      const rootMetadata = JSON.parse(await readFile(metadataPath, 'utf8'));
      metadata = {
        applicationId: rootMetadata.applicationId,
        ...(rootMetadata.elements?.[0] || {})
      };
    }
    expect('android-apk', info.size > 1024 * 1024, `APK is only ${info.size} bytes`);
    expect('android-apk-id', metadata?.applicationId === capacitor.appId,
      `APK applicationId ${metadata?.applicationId || 'unknown'} does not match ${capacitor.appId}`);
    expect('android-apk-version', metadata?.versionName === pkg.version,
      `APK versionName ${metadata?.versionName || 'unknown'} does not match ${pkg.version}`);
    notes.push({
      apk: {
        path: 'android/app/build/outputs/apk/debug/app-debug.apk',
        bytes: info.size,
        sha256: digest,
        applicationId: metadata?.applicationId || null,
        versionName: metadata?.versionName || null,
        versionCode: metadata?.versionCode || null
      }
    });
  }

  const result = {
    ok: failures.length === 0,
    version: pkg.version,
    checkedAt: new Date().toISOString(),
    checks,
    failures,
    notes
  };
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}

main().catch((error) => {
  console.error(JSON.stringify({ ok: false, error: error?.stack || String(error) }, null, 2));
  process.exitCode = 1;
});
