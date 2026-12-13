// Verify the final Pages artifact, including root or project-relative links.
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { EGGS } from '../src/creatures.js';
import { finds } from '../src/finds.js';
import { EGG_ORIGIN_THEORIES } from '../src/lore.js';

const read = file => readFile('dist/' + file, 'utf8');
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
assert.doesNotMatch(journal, /undefined|\{\{version\}\}|%BASE_URL%/);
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
