// Verify the final Pages artifact, including root or project-relative links.
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { EGGS } from '../src/creatures.js';
import { finds } from '../src/finds.js';
import { EGG_ORIGIN_THEORIES } from '../src/lore.js';
import { RELEASE_NOTES } from '../src/release_notes.js';

const read = file => readFile('dist/' + file, 'utf8');
const version = process.env.APK_VERSION || JSON.parse(await readFile('package.json', 'utf8')).version;
const journal = await read('index.html');
const game = await read('play.html');
const manifest = JSON.parse(await read('manifest.json'));
const root = new URL(process.env.BASE_PATH || '/', 'https://example.org');
assert.equal(manifest.id, './');
assert.equal(manifest.start_url, './play.html');
assert.ok(manifest.shortcuts.every(s => s.url.startsWith('./play.html?')));
assert.match(journal, /href=".\/play\.html"/);
assert.match(game, /id="app"/);
assert.match(await read('sw.js'), /^self.GAME_FILE = 'play.html'/);
assert.doesNotMatch(journal, /undefined|\{\{version\}\}|\{\{releaseHighlights\}\}|\{\{[^}]+\}\}|%BASE_URL%/);
assert.doesNotMatch(journal, /<script\b(?![^>]*\bsrc\s*=)[^>]*>/i, 'Inline <script> is forbidden in journal/index.html');
assert.ok(journal.includes(`v${version}`), `Expected version badge v${version} in dist/index.html`);
const releaseBase = `https://github.com/cjrutherford/something-in-the-static/releases/download/v${version}/`;
for (const asset of [
  `SomethingInTheStatic-${version}.apk`,
  `SomethingInTheStatic-${version}-x86_64.AppImage`,
  `SomethingInTheStatic-${version}-amd64.deb`,
  'SHA256SUMS.txt'
]) {
  assert.ok(journal.includes(`href="${releaseBase}${asset}"`), `Missing direct download link for ${asset}`);
}
const escapeHtml = (value) => value
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');
assert.ok(journal.includes(escapeHtml(RELEASE_NOTES.headline)), 'Missing release headline in dist/index.html');
for (const item of RELEASE_NOTES.highlights) {
  assert.ok(journal.includes(`<li>${escapeHtml(item)}</li>`), `Missing release highlight in dist/index.html: ${item}`);
}
for (const {id} of EGGS) assert.ok(journal.includes('id="' + id + '"'), id);
for (const {title} of EGG_ORIGIN_THEORIES) assert.ok(journal.includes(title), title);
for (const {zone} of finds) assert.ok(journal.includes('id="' + zone + '"'), zone);
assert.equal(journal.match(/<small>spoilers<\/small>/g)?.length, finds.length);
for (const html of [journal, game]) {
  for (const [, raw] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const link = new URL(raw, root);
    if (link.origin !== root.origin || link.hash) continue;
    assert.ok(link.pathname.startsWith(root.pathname), raw);
    await access('dist/' + link.pathname.slice(root.pathname.length));
  }
}
console.log('Journal, game, PWA launch targets and local links verified');
