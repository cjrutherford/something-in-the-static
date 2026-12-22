// Pages only. Keep APK, desktop, and standalone web builds game-first.
import { readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'vite';
import { EGGS, ALL_SPECIES } from '../src/creatures.js';
import { arrivals, thresholds } from '../src/journal.js';
import { EGG_ORIGIN_THEORIES, WARDEN_DOSSIERS } from '../src/lore.js';
import { finds } from '../src/finds.js';
import { fieldEntries } from '../src/field_notes.js';
import { RELEASE_NOTES } from '../src/release_notes.js';

const base = '/' + (process.env.BASE_PATH || '').split('/').filter(Boolean).map(s => s + '/').join('');
const version = process.env.APK_VERSION || JSON.parse(await readFile('package.json')).version;
if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Invalid Android release version');
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const art = {
  sunlit_plains: 'terra-sunlit-plains', ember_ridge: 'ignis-ember-ridge', abyssal_reef: 'abyssal-sunken-signal',
  cyber_grid: 'volt-cyber-grid', void_nexus: 'void-nexus', prism_reach: 'astral-observatory'
};
const frequency = fieldEntries({seasonRecords:{lore:Object.fromEntries(finds.map(({zone}) => ['sigil-' + zone, true]))}})
  .map(([title, observation]) => `<details><summary>${escape(title.split(' · ')[1].replace(/\b\w/g, c => c.toUpperCase()))}</summary><p>${escape(observation)}</p></details>`).join('');
const shells = EGGS.map(({ id, name }, i) => {
  const hatch = ALL_SPECIES[ALL_SPECIES[id].evolvesTo[0]];
  return `<article class="shell" id="${id}">
    <span class="serial">0${i + 1}</span><div class="specimen" data-sprite="${id}"></div>
    <h3>${escape(name)}</h3><p>${escape(arrivals[id])}</p>
    <div class="hatch"><span data-sprite="${hatch.id}"></span>Hatches into ${escape(hatch.name)}</div>
  </article>`;
}).join('');
const theories = EGG_ORIGIN_THEORIES.map(({title, summary}, i) =>
  `<article><span class="serial">Account 0${i + 1}</span><h3>${escape(title)}</h3><p>${escape(summary)}</p></article>`).join('');
const regions = finds.map(({zone, id, name, note}, i) => {
  const [title, sign] = thresholds[zone];
  const entries = fieldEntries({seasonRecords: {wardens:{[zone]: true}, lore:{['echo-' + id]:true}}});
  const dossier = WARDEN_DOSSIERS.find(record => record.zoneId === zone);
  const [warden, story] = dossier ? [dossier.title, dossier.summary] : entries[0];
  const echo = entries.at(-1)[1];
  return `<article class="region" id="${zone}">
    <img src="${base}backgrounds/${art[zone]}.webp" alt="" loading="lazy" width="1600" height="900">
    <div class="record"><span class="serial">Crossing 0${i + 1} / 06</span><h3>${escape(title)}</h3>
    <p>${escape(sign)}</p><h4>From the sill · ${escape(name)}</h4><p>${escape(note)}</p>
    <details><summary>Read the Warden’s record <small>spoilers</small></summary>
      <h4>${escape(warden)}</h4><p>${escape(story)}</p><p><em>${escape(echo)}</em></p>
      ${dossier ? `<blockquote>${escape(dossier.quote)}</blockquote>` : ''}
    </details></div>
  </article>`;
}).join('');

const releaseHighlights = RELEASE_NOTES.highlights
  .map(item => `<li>${escape(item)}</li>`)
  .join('');

await rename('dist/index.html', 'dist/play.html');
const manifest = JSON.parse(await readFile('dist/manifest.json'));
manifest.start_url = './play.html';
for (const shortcut of manifest.shortcuts) shortcut.url = shortcut.url.replace('./?', './play.html?');
await writeFile('dist/manifest.json', JSON.stringify(manifest, null, 2));
await writeFile('dist/sw.js', "self.GAME_FILE = 'play.html';\n" + await readFile('public/sw.js', 'utf8'));
await build({
  configFile: false, root: 'journal', base, publicDir: false,
  build: { outDir: resolve('dist'), emptyOutDir: false, assetsDir: 'journal-assets' },
  plugins: [{
    name: 'field-journal',
    transformIndexHtml(html) {
      return html.replace('<!--shells-->', shells).replace('<!--theories-->', theories)
        .replace('<!--frequency-->', frequency).replace('<!--regions-->', regions)
        .replaceAll('{{releaseHeadline}}', escape(RELEASE_NOTES.headline))
        .replaceAll('{{releaseHighlights}}', releaseHighlights)
        .replaceAll('{{version}}', version);
    }
  }]
});
