// Signal Codex encyclopedia drawer, species detail card, and lazy Mystery Archive.
import { observation } from '../observations.js';
import { spectrumLabel, spectrumGlyph, lineageChips } from './glyphs.js';
import { journalMarkup } from './journal.js';
import { seasonArchive } from './season_archive.js';
import { WORLD_GLOSSARY, EGG_ORIGIN_THEORIES, EGG_ORIGIN_NOTE } from '../lore.js';
import { mysteryProgress, loadMysteryCatalog } from '../mysteries.js';
import { escapeHtml } from './overlays.js';

const portraits = typeof __CODEX_PORTRAITS__ === 'undefined' ? {} : __CODEX_PORTRAITS__;

export function codexDrawerMarkup({ pet, speciesList, labels, getSpriteDataUrl }) {
  const discCount = Object.keys(pet.discoveredSpecies || {}).length;
  const mp = mysteryProgress(pet);
  return `
      <div class="drawer-header">
        <div class="drawer-title-group">
          <div class="drawer-title">📖 ${labels.codexUpper} ENCYCLOPEDIA</div>
          <div class="drawer-subtitle">Discovered ${discCount} / ${speciesList.length} Virtual Monsters · ${mp.unlockedClues}/${mp.totalClues} Clues</div>
        </div>
        <button class="drawer-close-btn" id="drawerCloseBtn">◀ SYSTEM</button>
      </div>
      <div class="drawer-body">
        <details class="codex-mysteries" id="codexMysteriesHost" ${mp.unlockedClues > 0 ? 'open' : ''}>
          <summary>
            <span>🔎 Mysteries &amp; Static Intercepts</span>
            <span class="codex-mysteries-count">${mp.unlockedClues}/${mp.totalClues} clues · ${mp.unlockedMysteries}/${mp.totalMysteries} solved</span>
          </summary>
          <div class="mystery-thread-list" id="codexMysteryThreads">
            <p class="mystery-thread-sub">Listening to the archive…</p>
          </div>
        </details>
        ${journalMarkup(pet)}
        <details class="codex-egg-origins">
          <summary class="codex-egg-origins-title">Field guide · Words from the Static</summary>
          <dl>${WORLD_GLOSSARY.map(({ term, text }) => `<dt><strong>${term}</strong></dt><dd>${text}</dd>`).join('')}</dl>
        </details>
        <section class="codex-egg-origins" aria-labelledby="eggOriginsTitle">
          <div class="codex-egg-origins-head">
            <div class="codex-egg-origins-title" id="eggOriginsTitle">🥚 EGG ORIGINS // THREE ACCOUNTS</div>
            <div class="codex-egg-origins-note">${EGG_ORIGIN_NOTE}</div>
          </div>
          <div class="codex-egg-origins-grid">
            ${EGG_ORIGIN_THEORIES.map((theory) => `
              <article class="codex-egg-theory" data-theory="${theory.id}">
                <h3>${theory.title}</h3>
                <p>${theory.summary}</p>
              </article>
            `).join('')}
          </div>
        </section>
        ${seasonArchive(pet)}
        <div id="codexExtraDossiers"></div>
        <div class="codex-grid">
          ${speciesList.map(sp => {
            const isDisc = !!pet.discoveredSpecies[sp.id];
            const thumb = isDisc ? getSpriteDataUrl(sp.id, sp.element) : '';
            return `
              <button class="codex-card ${isDisc ? '' : 'undiscovered'}" data-codex-id="${sp.id}">
                ${isDisc
                  ? `<img class="evo-sprite-thumb" src="${thumb}" alt="" />`
                  : `<div class="evo-sprite-thumb" style="display:flex;align-items:center;justify-content:center;font-weight:900;color:#94a3b8;">???</div>`
                }
                <div style="font-size:0.78rem; font-weight:800; color:#fff;">${isDisc ? sp.name : '???'}</div>
                <div style="font-size:0.65rem; color:#38bdf8;">${sp.stage} • ${spectrumGlyph(sp.element, 12)}${sp.element}</div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
}

export async function hydrateMysteryArchive(drawer, pet) {
  const listEl = drawer?.querySelector('#codexMysteryThreads');
  if (!listEl) return;
  try {
    const { MYSTERY_COPY, CLUE_COPY, EXTRA_WARDEN_DOSSIERS, EXTRA_FREQUENCY_NOTES } = await loadMysteryCatalog();
    if (!listEl.isConnected) return;
    const mp = mysteryProgress(pet);
    listEl.innerHTML = mp.threads.map((t) => {
      const copy = MYSTERY_COPY[t.id] || { title: t.id, subtitle: '', revelation: '' };
      const cluesHtml = t.clues.map((c) => {
        const cc = CLUE_COPY[c.id];
        if (!cc) return '';
        if (c.unlocked) {
          return `<li>✓ <strong>${escapeHtml(cc.title)}:</strong> ${escapeHtml(cc.journalNote)}</li>`;
        }
        return c.id === t.nextClueId
          ? `<li class="locked">○ <strong>Lead:</strong> ${escapeHtml(cc.leadHint)}</li>`
          : `<li class="locked">○ Undiscovered signal fragment</li>`;
      }).join('');
      const revHtml = t.solved && copy.revelation
        ? `<div class="mystery-revelation"><strong>Synthesis:</strong> ${escapeHtml(copy.revelation)}</div>`
        : '';
      return `
        <article class="mystery-thread ${t.solved ? 'solved' : ''}">
          <div class="mystery-thread-head">
            <span class="mystery-thread-title">${t.solved ? '✦ ' : ''}${escapeHtml(copy.title)}</span>
            <span class="mystery-thread-progress">${t.solved ? 'SOLVED' : `${t.unlockedCount}/${t.totalCount} CLUES`}</span>
          </div>
          <p class="mystery-thread-sub">${escapeHtml(copy.subtitle)}</p>
          <ul class="mystery-clues">${cluesHtml}</ul>
          ${revHtml}
        </article>`;
    }).join('');

    const dossierHost = drawer.querySelector('#codexExtraDossiers');
    if (dossierHost && dossierHost.isConnected) {
      const wardens = pet?.seasonRecords?.wardens || {};
      const lore = pet?.seasonRecords?.lore || {};
      const dossierRows = EXTRA_WARDEN_DOSSIERS.map((d) => {
        const unlocked = wardens[d.zoneId] === true;
        return `
          <article class="codex-egg-theory">
            <h3>${unlocked ? '✦ ' : '🔒 '}${escapeHtml(d.title)}</h3>
            <p>${escapeHtml(unlocked ? d.summary : d.requirement)}</p>
            ${unlocked && d.quote ? `<p style="font-style:italic;color:#94a3b8;margin-top:4px;">"${escapeHtml(d.quote)}"</p>` : ''}
          </article>`;
      }).join('');
      const freqRows = Object.entries(EXTRA_FREQUENCY_NOTES)
        .filter(([zone]) => lore['sigil-' + zone] === true)
        .map(([zone, text]) => `<dt><strong>The seventh frequency · ${escapeHtml(zone.replaceAll('_', ' '))}</strong></dt><dd>${escapeHtml(text)}</dd>`)
        .join('');
      dossierHost.innerHTML = `
        <details class="codex-egg-origins">
          <summary class="codex-egg-origins-title">Warden Dossiers · Five Thresholds</summary>
          <div class="codex-egg-origins-grid" style="margin-top:8px;">${dossierRows}</div>
          ${freqRows ? `<dl style="margin-top:10px;">${freqRows}</dl>` : ''}
        </details>`;
    }
  } catch {
    if (listEl.isConnected) listEl.innerHTML = '<p class="mystery-thread-sub">Archive unavailable offline until cached.</p>';
  }
}

export function codexDetailMarkup({ sp, isDisc, thumb }, archive = portraits) {
  const art = archive[sp.id];
  return `
      <div class="drawer-header">
        <div class="drawer-title-group">
          <div class="drawer-title">📖 CODEX ENTRY: ${isDisc ? sp.name.toUpperCase() : 'UNKNOWN SPECIMEN'}</div>
          <div class="drawer-subtitle">${spectrumLabel(sp.element)} · ${sp.stage}</div>
        </div>
        <button class="drawer-close-btn" id="drawerCloseBtn">◀ BACK TO CODEX</button>
      </div>
      <div class="codex-lineage-strip">${lineageChips(sp.lineages || [])}</div>
      <div class="drawer-body">
        <div class="status-hero-banner">
          ${isDisc
            ? `<img class="evo-sprite-thumb" style="width:96px;height:96px;image-rendering:${art ? 'auto' : 'pixelated'}" src="${art || thumb}" alt="${sp.name}" />`
            : `<div class="evo-sprite-thumb" style="width:72px;height:72px;display:flex;align-items:center;justify-content:center;font-size:1.5rem;color:#94a3b8;">???</div>`
          }
          <div style="display:flex;flex-direction:column;gap:6px;">
            <div style="font-size:1.1rem;font-weight:900;color:#fff;">${isDisc ? sp.name : '??? (Undiscovered Species)'}</div>
            <div style="font-size:0.8rem;color:#38bdf8;font-weight:700;">Passive Ability: ${isDisc ? (sp.ability || 'Battle Focus') : '???'}</div>
            <div style="font-size:0.82rem;color:#cbd5e1;line-height:1.45;">
              ${isDisc ? observation(sp) : 'Raise and evolve your companions through different stat, diet, and expedition paths to unlock this entry.'}
            </div>
          </div>
        </div>
      </div>
    `;
}
