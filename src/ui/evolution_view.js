import { spectrumGlyph } from './glyphs.js';

// Evolution web / live forecast card markup.
export function evolutionTreeMarkup({ pet, forecast, branches, safeIdx, sel, proj, curThumb, getSpriteDataUrl }) {
  return `
      <div class="drawer-header">
        <div class="drawer-title-group">
          <div class="drawer-title">🧬 EVOLUTION WEB & LIVE FORECAST</div>
          <div class="drawer-subtitle">${pet.name} (${pet.species.name}) • Stage ${forecast.stage} → ${forecast.nextStageLabel}</div>
        </div>
        <button class="drawer-close-btn" id="drawerCloseBtn">✕ CLOSE</button>
      </div>
      <div class="drawer-body">
        <div class="evo-epoch-banner">
          <div class="evo-epoch-top">
            <div style="display:flex; align-items:center; gap:10px;">
              <img class="evo-sprite-thumb" src="${curThumb}" alt="" />
              <div>
                <div class="evo-stage-tag">${pet.species.name.toUpperCase()} (${pet.species.stage})</div>
                <div style="font-size:0.74rem; color:#94a3b8;">
                  ${forecast.stage >= 5
                    ? 'Eternal Ascendant Stage Reached'
                    : `Epoch Elapsed: ${forecast.epochHours.toFixed(1)}h / ${forecast.targetEpochHours}h (${forecast.remainingText})`
                  }
                </div>
              </div>
            </div>
            ${proj ? `
              <div class="evo-trajectory-tag ${proj.isPenalty ? 'penalty' : ''}">
                ${proj.isPenalty ? '⚠️ PENALTY TRAJECTORY:' : '🔮 CURRENT TRAJECTORY:'} ${proj.targetSpecies?.name || proj.targetId}
              </div>
            ` : ''}
          </div>
          <div class="evo-progress-track">
            <div class="evo-progress-fill" style="width: ${forecast.epochProgressPct || 0}%"></div>
          </div>
        </div>

        ${branches.length > 0 ? `
          <div style="font-size:0.74rem; font-weight:800; color:#38bdf8; letter-spacing:0.6px;">
            SELECT AN EVOLUTION BRANCH TO INSPECT REQUIREMENTS (${branches.length} PATHS):
          </div>
          <div class="evo-branch-strip">
            ${branches.map((b, idx) => {
              const sp = b.targetSpecies || { name: b.targetId, element: pet.species.element };
              const thumb = getSpriteDataUrl(b.targetId, sp.element);
              const isProj = proj && proj.targetId === b.targetId;
              return `
                <button class="evo-branch-node ${idx === safeIdx ? 'selected' : ''} ${isProj ? 'projected' : ''}" data-branch-idx="${idx}">
                  <img class="evo-sprite-thumb" src="${thumb}" alt="" />
                  <div class="evo-branch-meta">
                    <div class="evo-branch-name">${sp.name}</div>
                    <div class="evo-branch-arch">${b.archetype}</div>
                    <div class="evo-branch-match" style="color:${b.isPenalty ? '#f87171' : b.met ? '#4ade80' : '#fbbf24'};">
                      ${isProj ? '★ PROJECTED • ' : ''}${b.matchPercent}% Match
                    </div>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        ` : ''}

        ${sel ? `
          <div class="evo-recipe-card">
            <div class="evo-recipe-header">
              <div>
                <div style="font-size:0.92rem; font-weight:900; color:#fff;">
                  📋 ${sel.targetSpecies?.name?.toUpperCase() || sel.targetId} — ${sel.archetype.toUpperCase()} RECIPE
                </div>
                <div style="font-size:0.73rem; color:#94a3b8;">
                  ${spectrumGlyph(sel.targetSpecies?.element || pet.species.element, 12)} Element: ${sel.targetSpecies?.element || pet.species.element} • Ability: ${sel.targetSpecies?.ability || 'Awakened Power'}
                </div>
              </div>
              <span class="dom-card-badge" style="color:${sel.met ? '#4ade80' : '#fbbf24'}; border-color:${sel.met ? '#4ade80' : '#fbbf24'};">
                ${sel.metCount} / ${sel.totalCount} CRITERIA MET
              </span>
            </div>
            <div class="evo-criteria-grid">
              ${sel.criteria.map(c => `
                <div class="evo-criterion-item ${c.met ? 'met' : ''}">
                  <div class="evo-criterion-row">
                    <span style="color:${c.met ? '#4ade80' : '#e2e8f0'};">${c.met ? '✅' : '⏳'} ${c.label}</span>
                    <span style="color:${c.met ? '#4ade80' : '#38bdf8'};">${c.currentText}</span>
                  </div>
                  <div class="meter-bar-bg">
                    <div class="meter-bar-fill" style="width:${c.progressPct}%; background:${c.met ? '#10b981' : '#38bdf8'};"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${forecast.canEvolveNow ? `
          <button class="evo-cta-btn ready" id="btnDomEvolveNow">
            ✨ ASCEND NOW INTO ${(proj?.targetSpecies?.name || 'NEXT STAGE').toUpperCase()}!
          </button>
        ` : pet.hasFailedStage ? `
          <button class="evo-cta-btn retry" id="btnDomRetryStage">
            🔄 RETRY STAGE CHECKPOINT (REWIND PENALTY FORM)
          </button>
        ` : ''}
      </div>
    `;
}
