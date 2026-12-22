#!/usr/bin/env node
// Generate player-facing GitHub Release notes or copy-paste announcements
// from the single-source src/release_notes.js module.
//
// Usage:
//   node scripts/release-notes.mjs --format github [--version X.Y.Z]
//   node scripts/release-notes.mjs --format announce [--version X.Y.Z]

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RELEASE_NOTES } from '../src/release_notes.js';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const REPO_URL = 'https://github.com/cjrutherford/something-in-the-static';
const PAGES_URL = 'https://cjrutherford.github.io/something-in-the-static';
const SEMVER_RE = /^\d+\.\d+\.\d+$/;

function normalizeVersion(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim().replace(/^[vV]/, '');
}

export function buildReleaseLinks(version) {
  const tag = `v${version}`;
  const dlBase = `${REPO_URL}/releases/download/${tag}`;
  const apkFile = `SomethingInTheStatic-${version}.apk`;
  const appImageFile = `SomethingInTheStatic-${version}-x86_64.AppImage`;
  const debFile = `SomethingInTheStatic-${version}-amd64.deb`;
  const webZipFile = `SomethingInTheStatic-${version}-web.zip`;
  return {
    tag,
    playUrl: `${PAGES_URL}/play.html`,
    hubUrl: `${PAGES_URL}/#download`,
    pagesUrl: `${PAGES_URL}/`,
    releaseTagUrl: `${REPO_URL}/releases/tag/${tag}`,
    releasesUrl: `${REPO_URL}/releases`,
    apkFile,
    apkUrl: `${dlBase}/${apkFile}`,
    appImageFile,
    appImageUrl: `${dlBase}/${appImageFile}`,
    debFile,
    debUrl: `${dlBase}/${debFile}`,
    webZipFile,
    webZipUrl: `${dlBase}/${webZipFile}`,
    sumsFile: 'SHA256SUMS.txt',
    sumsUrl: `${dlBase}/SHA256SUMS.txt`
  };
}

export function formatGithubNotes(version, notes = RELEASE_NOTES) {
  const links = buildReleaseLinks(version);
  const highlights = (notes.highlights || []).map((item) => `- ${item}`).join('\n');
  const up = notes.upgradeNotes || {};

  return [
    `## Something in the Static ${links.tag} — ${notes.headline}`,
    '',
    notes.summary,
    '',
    '### Highlights',
    highlights,
    '',
    '### Upgrading from v1.0–v1.2.1',
    `- **Web / Installed PWA:** ${up.web} Play at ${links.playUrl}. The downloadable web ZIP serves from a site root.`,
    `- **Android (Official Signed APK):** ${up.android} Tap **✦ Float** beside the companion slots and allow *Display over other apps* for the roaming companion and live DigiVice (\`−\` to collapse, \`Full\` to return to the sanctuary). Use **Tools → Install / Widget Hub → Add Habitat** for the animated 3×2 home-screen widget (reduced motion pauses roaming).`,
    `- **Android (Upgrading from a Debug APK):** Android cannot upgrade a debug build in place. ${up.androidDebug} Open **System → Export Save Backup** and confirm the \`.aether\` file is safe outside the app **before** uninstalling, then install \`${links.apkFile}\` and use **Restore Save Backup**.`,
    `- **Linux Desktop (AppImage / \`.deb\`):** ${up.linux} Linux packages are unsigned.`,
    `- **Future Updates:** ${up.crossDevice} Once updated to \`${links.tag}\`, future versions notify you automatically in-app (and you can check manually any time under **Tools → Check for Updates**).`,
    '',
    `### Direct Downloads (${links.tag})`,
    '| Platform | Download | Notes |',
    '| --- | --- | --- |',
    `| Web / PWA | [Play in Browser](${links.playUrl}) · [Upgrade Hub](${links.hubUrl}) | Auto-updates via service worker |`,
    `| Android (Signed APK) | [\`${links.apkFile}\`](${links.apkUrl}) | Release-signed; installs over previous official APK |`,
    `| Linux AppImage (\`x86_64\`) | [\`${links.appImageFile}\`](${links.appImageUrl}) | Portable executable (unsigned) |`,
    `| Linux Debian / Ubuntu (\`.deb\`) | [\`${links.debFile}\`](${links.debUrl}) | System package (unsigned) |`,
    `| Self-Hosted Web Bundle | [\`${links.webZipFile}\`](${links.webZipUrl}) | Static bundle served from site root |`,
    `| Verification Checksums | [\`${links.sumsFile}\`](${links.sumsUrl}) | Verify with \`sha256sum --check SHA256SUMS.txt\` |`,
    ''
  ].join('\n');
}

export function formatAnnounceNotes(version, notes = RELEASE_NOTES) {
  const links = buildReleaseLinks(version);
  const highlights = (notes.highlights || []).map((item) => `• ${item}`).join('\n');

  return [
    `✨ Something in the Static ${links.tag} — ${notes.headline}`,
    '',
    notes.summary,
    '',
    'What’s new:',
    highlights,
    '',
    'Upgrading from v1.0–v1.2.1:',
    '• Web / PWA: open or reload the browser game — updates apply automatically and keep your save.',
    `• Android: install ${links.apkFile} over an official signed APK to keep your save (if coming from a debug APK, export a .aether backup first before uninstalling).`,
    '• Linux Desktop: grab the new AppImage or .deb — your sanctuary data stays in your user profile.',
    '• After updating once, future releases notify you automatically in-app!',
    '',
    `Upgrade Hub & Field Journal: ${links.hubUrl}`,
    `Play in Browser: ${links.playUrl}`,
    `Android Signed APK: ${links.apkUrl}`,
    `All Releases & Linux Downloads: ${links.releaseTagUrl}`,
    ''
  ].join('\n');
}

function parseArgs(argv) {
  let format = 'github';
  let version = '';
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      help = true;
    } else if (arg === '--format') {
      format = argv[++i] || '';
    } else if (arg.startsWith('--format=')) {
      format = arg.slice('--format='.length);
    } else if (arg === '--version') {
      version = argv[++i] || '';
    } else if (arg.startsWith('--version=')) {
      version = arg.slice('--version='.length);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return { format, version, help };
}

function usage() {
  return [
    'Usage: node scripts/release-notes.mjs --format <github|announce> [--version X.Y.Z]',
    '',
    'Options:',
    '  --format   Output format: "github" (default) or "announce"',
    '  --version  Release semver (defaults to package.json version)',
    '  -h, --help Show this help message'
  ].join('\n');
}

async function resolveVersion(flagVersion) {
  const candidate = flagVersion
    ? normalizeVersion(flagVersion)
    : normalizeVersion(JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8')).version);
  if (!SEMVER_RE.test(candidate)) {
    throw new Error(`Invalid release version "${candidate || flagVersion}". Expected X.Y.Z.`);
  }
  return candidate;
}

async function main() {
  const { format, version: flagVersion, help } = parseArgs(process.argv.slice(2));
  if (help) {
    process.stdout.write(`${usage()}\n`);
    return;
  }
  if (format !== 'github' && format !== 'announce') {
    throw new Error(`Unsupported --format "${format}". Expected "github" or "announce".`);
  }
  const version = await resolveVersion(flagVersion);
  const output = format === 'github'
    ? formatGithubNotes(version)
    : formatAnnounceNotes(version);
  process.stdout.write(output);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    process.stderr.write(`Error: ${error.message}\n${usage()}\n`);
    process.exit(1);
  });
}
