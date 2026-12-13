// Codex species-detail card markup.
import { observation } from '../observations.js';
import { spectrumLabel, lineageChips } from './glyphs.js';
const portraits = typeof __CODEX_PORTRAITS__ === 'undefined' ? {} : __CODEX_PORTRAITS__;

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
