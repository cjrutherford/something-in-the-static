#!/usr/bin/env node
// Rebrand inventory generator (read-only).
//
// Scans only git-tracked files, so generated bundles (dist-desktop/,
// android/app/src/main/assets/public/, release/) never pollute the audit.
// Every line containing "aetheria"/"aether" is classified with an explicit
// compatibility verdict. Stable identifiers are never proposed for change.
// Classification is line-level and priority-ordered: if a line carries both a
// stable identifier and prose, the stable verdict wins (conservative).
//
// Usage:
//   node scripts/rebrand-inventory.mjs            # write docs/rebrand/rebrand-inventory.csv
//   node scripts/rebrand-inventory.mjs --stdout   # print CSV to stdout
//   node scripts/rebrand-inventory.mjs --summary  # print category counts only

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2);
const argSet = new Set(args);
const outArg = args.find((a) => a.startsWith('--out='));
const MATCH = /[A-Za-z0-9_./:-]*aether[A-Za-z0-9_./:-]*/gi;

// The audit writes about "aetheria" itself; scanning that prose would inflate
// the inventory. Keep the audit workspace out of its own measurement.
const SKIP_PATH = /^(docs\/rebrand\/|scripts\/rebrand-inventory\.mjs$)/;

const ARCHIVE_RE = /^(docs\/(superpowers|phase\d)|docs\/(phase|release-audit|native-status|deployment))/i;
const COMPANION_FILES = /^(src\/pet\.js|src\/storage\.js|src\/ui\/runtime_status\.js)$/;

// Ordered rules. First match wins. `stable: true` => proposed value UNCHANGED.
const RULES = [
  { id: 'save-salt', re: /AETHERIA_SECRET_SALT/i, stable: true, owner: 'src/storage.js', note: 'save signature salt; changing invalidates every existing save signature' },
  { id: 'message-type', re: /AETHERIA_NOTIFICATION_ACTION/, stable: true, owner: 'public/sw.js + src/main.js', note: 'postMessage contract between service worker and app' },
  { id: 'debug-global', re: /__AETHERIA_DEBUG__/, stable: true, owner: 'src/main.js', note: 'debug/automation global used by harnesses' },
  { id: 'save-key', re: /AETHERIA_[A-Z0-9_]+/, stable: true, owner: 'src/storage.js', note: 'localStorage key; changing it silently loses progress' },

  { id: 'platform-package-path', re: /com\/aetheria\/vpet/i, stable: true, owner: 'android/app/src/main/java', note: 'Java package path; tied to applicationId' },
  { id: 'platform-id', re: /com\.aetheria\.vpet/i, stable: true, owner: 'android + electron + capacitor', note: 'applicationId / appId / bundle id; changing creates a new install and orphans app data' },
  { id: 'plugin-name', re: /AetheriaBubble/i, stable: true, owner: 'capacitor plugin', note: 'Capacitor plugin name shared by JS and Java; renaming breaks the bridge' },
  { id: 'widget-bundle-id', re: /AetheriaKonfabWidget/i, stable: true, owner: 'src/widget.js', note: 'Konfabulator widget identifier' },
  { id: 'android-resource', re: /ic_stat_aetheria/i, stable: true, owner: 'android res', note: 'notification small-icon drawable name' },
  { id: 'protocol-scheme', re: /aetheria:\/\/|APP_SCHEME/i, stable: true, owner: 'electron/main.cjs', note: 'custom protocol / deep-link scheme; changing breaks packaged loads and external links' },

  { id: 'cache-identity', re: /aetheria-vpet-/i, stable: true, owner: 'public/sw.js', note: 'service-worker cache prefix; changing abandons installed offline shells' },
  { id: 'offline-flag', re: /aetheria-offline|aetheriaOffline/i, stable: true, owner: 'public/sw.js', note: 'offline page dataset flag' },
  { id: 'notification-channel', re: /aetheria_(companion_bubble|active_monster_shortcut)|aetheria-companion-bubble/i, stable: true, owner: 'capacitor.config.json / android', note: 'notification channel and shortcut IDs persisted by Android' },
  { id: 'app-event', re: /aetheria-save-(status|conflict|coordinator)/i, stable: true, owner: 'src/storage.js + src/ui/runtime_status.js', note: 'in-app CustomEvent / BroadcastChannel names' },

  { id: 'schema-field', re: /aetherData|aetherGems|meditateAether/i, stable: true, owner: 'save schema + game logic', note: 'persisted save field / method name' },
  { id: 'save-extension', re: /\.aether\b|aether\)\$/i, stable: true, owner: 'save export', note: 'backup file extension' },

  { id: 'species-id', re: /apex_aetherwyrm|aetherwyrm/i, stable: true, owner: 'src/creatures.js', note: 'existing species ID; evolution links depend on it' },
  { id: 'species-display', re: /Aether-Wyrm/i, stable: true, owner: 'src/creatures.js', note: 'existing species display name; handoff forbids renaming established species' },

  { id: 'build-path', re: /aetheria-test|aetheria-(visual|soak|smoke|e2e|device-matrix|save-cycle|pwa-check|desktop-linux|debug-apk|canvas-visual|vpet)|aetheria\.length|cacheInfo\.aetheria|\/aetheria\/|docker .*aetheria/i, stable: true, owner: 'build + test harnesses', note: 'build path, deploy base path, artifact name or test temp prefix' },
  { id: 'backup-filename', re: /Aetheria_Backup/i, stable: false, owner: 'src/storage.js', note: 'export filename prefix; old backups still import, so cosmetic but user-visible' },

  { id: 'archive-doc', re: /aetheria|aether/i, stable: true, owner: 'docs/archive', note: 'historical report or plan; keep as written record', files: ARCHIVE_RE },

  { id: 'legacy-data-path', re: /LEGACY_USER_DATA_DIR|Aetheria V-Pet Neo/i, stable: true, owner: 'electron/main.cjs', note: 'pinned pre-rebrand Electron profile path; required for save continuity' },
  { id: 'test-harness', re: /aether/i, stable: true, owner: 'tests + dev harnesses', note: 'test code or dev tooling, not shipped product copy', files: /^(tests\/|scripts\/(pwa-check|release-audit|save-cycle|smoke|e2e|visual|canvas-visual|device-matrix|soak|generate-icons)\.)/ },
  { id: 'legacy-name', re: /legacyName/i, stable: true, owner: 'src/brand.js', note: 'intentionally retained legacy name constant; never rendered' },
  { id: 'ui-label', re: /AETHER-CAST|Aether-?Codex/i, stable: false, owner: 'src/main.js', note: 'brand-facing in-game HUD/encyclopedia label; rename is a content decision, not a mechanic' },
  { id: 'in-world-term', re: /\bAether\b(?!ia)/i, stable: true, owner: 'gameplay copy', note: 'in-world resource/skill term (Aether Gems, Aether Blast, Aether Resonance); not the product name' },

  { id: 'companion-default-name', re: /['"]Aetheria['"]/, stable: false, owner: 'save default', note: 'default companion name, persisted into existing saves; requires an explicit compatibility decision', files: COMPANION_FILES },
  { id: 'dev-metadata', re: /aetheria\.(local|example)/i, stable: false, owner: 'package metadata', note: 'placeholder developer email / homepage' },
  { id: 'product-name', re: /Aetheria/i, stable: false, owner: 'brand', note: 'public product name; migrate to Something in the Static' }
];

function classify(line, file) {
  for (const rule of RULES) {
    if (rule.files && !rule.files.test(file)) continue;
    if (rule.re.test(line)) return rule;
  }
  return { id: 'unknown', stable: false, owner: 'unclassified', note: 'manual review required' };
}

function trackedFiles() {
  const out = execFileSync('git', ['ls-files', '-z'], { cwd: root, maxBuffer: 64 * 1024 * 1024 });
  return out.toString('utf8').split('\0').filter(Boolean);
}

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

const BINARY_RE = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|mp3|wav|ogg|zip|apk|deb|appimage)$/i;
const rows = [];
const totals = new Map();

for (const file of trackedFiles()) {
  if (BINARY_RE.test(file)) continue;
  if (SKIP_PATH.test(file)) continue;
  let text;
  try {
    text = execFileSync('git', ['show', `HEAD:${file}`], { cwd: root, maxBuffer: 16 * 1024 * 1024 }).toString('utf8');
  } catch {
    continue;
  }
  if (text.includes('\0')) continue;
  text.split(/\r?\n/).forEach((line, index) => {
    MATCH.lastIndex = 0;
    const tokens = new Set();
    let m;
    while ((m = MATCH.exec(line))) tokens.add(m[0]);
    if (tokens.size === 0) return;
    const rule = classify(line, file);
    totals.set(rule.id, (totals.get(rule.id) || 0) + 1);
    rows.push([
      file,
      index + 1,
      [...tokens].join(' | '),
      line.trim().slice(0, 240),
      rule.owner,
      rule.id,
      rule.stable ? 'preserve' : 'migrate',
      rule.stable ? 'UNCHANGED' : 'REVIEW',
      rule.stable ? 'none' : 'owner decision',
      rule.note,
      rule.stable ? 'green' : 'amber',
      'audit'
    ]);
  });
}

const header = ['path', 'line', 'matched', 'context', 'semantic_owner', 'category', 'action', 'verdict', 'migration_mechanism', 'compatibility_risk', 'test', 'status'];
const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n') + '\n';

const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]);

if (argSet.has('--summary')) {
  console.log(`rows: ${rows.length}`);
  for (const [k, v] of sorted) console.log(`${String(v).padStart(5)}  ${k}`);
} else if (argSet.has('--stdout')) {
  process.stdout.write(csv);
} else {
  const target = outArg
    ? path.resolve(root, outArg.slice('--out='.length))
    : path.join(root, 'docs/rebrand/rebrand-inventory.csv');
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, csv);
  console.log(`wrote ${path.relative(root, target)} (${rows.length} rows)`);
  for (const [k, v] of sorted) console.log(`${String(v).padStart(5)}  ${k}`);
}
