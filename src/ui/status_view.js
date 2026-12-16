import { careRecoveryMarkup } from './care_recovery.js';
// Status / lineage / bounty dashboard markup.
// Event wiring stays in main.js; this module owns only the visual structure.
import { spectrumGlyph, lineageChips } from './glyphs.js';
import { escapeHtml } from './overlays.js';
export function statusDashboardMarkup({
  pet, sp, thumb, sat, nrg, hap, dsc, quests, speechObj, env,
  statusTab, telemetrySnapshot, ALL_SPECIES
}) {
  const milestoneState = pet.getStageMilestoneState?.() || null;
  const milestoneChips = milestoneState
    ? milestoneState.milestones.map((entry) => {
        const state = entry.claimed ? 'claimed' : entry.pct === milestoneState.next ? 'next' : 'locked';
        return `<div class="milestone-chip ${state}">
          <strong>${entry.pct}%</strong>
          <span>${entry.claimed ? 'CLAIMED' : entry.pct === milestoneState.next ? 'NEXT' : 'LOCKED'}</span>
          <small>${entry.reward?.label || ''}</small>
        </div>`;
      }).join('')
    : '';
  const milestoneMarkup = milestoneState
    ? `<div class="status-panel-box" style="margin-top:10px;">
        <div class="status-box-title">🏁 STAGE MILESTONES — ${milestoneState.progressPct}%</div>
        <div class="milestone-track">${milestoneChips}</div>
        <div style="font-size:0.7rem;color:#94a3b8;margin-top:5px;">
          ${milestoneState.next ? `Next reward at ${milestoneState.next}% of this stage.` : 'All stage milestones claimed.'}
        </div>
      </div>`
    : '';

  return `
      <div class="drawer-header">
        <div class="drawer-title-group">
          <div class="drawer-title">📊 COMPANION STATUS & TAMER RECORD</div>
          <div class="drawer-subtitle">${pet.name} (${sp.name}) • Age: ${pet.ageDays.toFixed(1)} Days • Weight: ${pet.weight}g</div>
        </div>
        <button class="drawer-close-btn" id="drawerCloseBtn">✕ CLOSE</button>
      </div>
      <div class="drawer-body">
        <div class="status-tabs-row" role="tablist" aria-label="Status dashboard tabs">
          <button class="status-tab-btn ${statusTab === 0 ? 'active' : ''}" data-status-tab="0" role="tab" aria-selected="${statusTab === 0 ? 'true' : 'false'}">⚡ VITALS & RPG ATTRIBUTES</button>
          <button class="status-tab-btn ${statusTab === 1 ? 'active' : ''}" data-status-tab="1" role="tab" aria-selected="${statusTab === 1 ? 'true' : 'false'}">📜 DAILY BOUNTIES & TELEMETRY</button>
        </div>

        <div class="status-hero-banner">
          <img class="evo-sprite-thumb" style="width:56px; height:56px;" src="${thumb}" alt="" />
          <div style="flex:1;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <div style="font-size:1rem; font-weight:900; color:#fff;">${escapeHtml(pet.name)} — ${sp.name} (${sp.stage})</div>
              <button class="rename-pet-btn" id="btnRenamePet" type="button"
                title="Rename companion" aria-label="Rename companion">✏️</button>
            </div>
            <div style="font-size:0.76rem; color:#38bdf8; font-weight:700;">
              ${spectrumGlyph(sp.element, 13)} Element: ${sp.element}${sp.secondaryElement ? ` / ${sp.secondaryElement}` : ''} • Trait: ${pet.trait.name} ${pet.trait.tag}
              <div class="status-lineage-row">${lineageChips(sp.lineages || [])}</div>
            </div>
            <div style="font-size:0.74rem; color:#fde047; margin-top:2px;">
              Passive Ability: [${sp.ability || 'Signal Resonance'}] • Tamer Bond Lv.${pet.tamerBondLevel} (${pet.tamerBondXp} XP)
            </div>
          </div>
        </div>

        ${statusTab === 0 ? `
          <div class="status-two-col">
            <div class="status-panel-box">
              <div class="status-box-title">💓 BIO-VITALS & CARE QUALITY</div>
              <div class="meter-row">
                <div class="meter-label-line"><span>🍖 Satiety</span><span>${sat}%</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${sat}%; background:#f97316;"></div></div>
              </div>
              <div class="meter-row">
                <div class="meter-label-line"><span>⚡ Energy</span><span>${nrg}%</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${nrg}%; background:#38bdf8;"></div></div>
              </div>
              <div class="meter-row">
                <div class="meter-label-line"><span>💖 Happiness</span><span>${hap}%</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${hap}%; background:#ec4899;"></div></div>
              </div>
              <div class="meter-row">
                <div class="meter-label-line"><span>🛡️ Discipline</span><span>${dsc}%</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${dsc}%; background:#10b981;"></div></div>
              </div>
              <div style="font-size:0.75rem; font-weight:800; color:${pet.careMistakes === 0 ? '#4ade80' : '#f87171'}; margin-top:4px;">
                Care Mistakes (This Stage): ${pet.careMistakes} ${pet.careMistakes === 0 ? '★ Perfect Care' : '⚠️ Watch Vitals'}
              </div>
              ${careRecoveryMarkup(pet)}
            </div>

            <div class="status-panel-box">
              <div class="status-box-title">⚔️ COMBAT ATTRIBUTES & INVENTORY</div>
              <div class="meter-row">
                <div class="meter-label-line"><span>🔥 Attack (ATK)</span><span>${pet.atk}</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${Math.min(100, (pet.atk / 120) * 100)}%; background:#ef4444;"></div></div>
              </div>
              <div class="meter-row">
                <div class="meter-label-line"><span>🛡️ Defense (DEF)</span><span>${pet.def}</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${Math.min(100, (pet.def / 120) * 100)}%; background:#3b82f6;"></div></div>
              </div>
              <div class="meter-row">
                <div class="meter-label-line"><span>💨 Speed (SPD)</span><span>${pet.spd}</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${Math.min(100, (pet.spd / 120) * 100)}%; background:#10b981;"></div></div>
              </div>
              <div class="meter-row">
                <div class="meter-label-line"><span>🔮 Spirit (SPI)</span><span>${pet.spi}</span></div>
                <div class="meter-bar-bg"><div class="meter-bar-fill" style="width:${Math.min(100, (pet.spi / 120) * 100)}%; background:#a855f7;"></div></div>
              </div>
              <div style="font-size:0.75rem; font-weight:700; color:#cbd5e1; margin-top:4px;">
                💎 ${pet.inventory?.elementalShards || 0} Shards • 📜 ${pet.inventory?.ancientRunes || 0} Runes • 🔥 ${pet.careStreak?.days || 0}d streak • 🏆 ${pet.battlesWon}W / ${pet.battlesLost}L
              </div>
            </div>
          </div>
          ${milestoneMarkup}
        ` : `
          <div class="status-two-col">
            <div class="status-panel-box">
              <div class="status-box-title">🎯 DAILY TAMER BOUNTIES</div>
              ${quests.map(q => {
                const qPct = Math.min(100, Math.round((q.current / Math.max(1, q.target)) * 100));
                return `
                  <div class="meter-row">
                    <div class="meter-label-line">
                      <span>${q.completed ? '✅' : '⏳'} ${q.text}</span>
                      <span>${q.current}/${q.target}</span>
                    </div>
                    <div class="meter-bar-bg">
                      <div class="meter-bar-fill" style="width:${qPct}%; background:${q.completed ? '#10b981' : '#38bdf8'};"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            <div class="status-panel-box">
              <div class="status-box-title">🧬 LINEAGE & HOST SYMBIOSIS</div>
              <div style="font-size:0.78rem; color:#e2e8f0;">
                <strong>Evolution History:</strong> ${(pet.lineageHistory || [pet.speciesId]).map(id => ALL_SPECIES[id]?.name || id).join(' → ')}
              </div>
              <div style="font-size:0.78rem; color:#fde047;">
                <strong>Host Symbiosis:</strong> ${env.buffActive ? `${env.buffLabel} — ${env.buffDescription}` : `${env.circadianIcon || '✨'} ${env.circadianLabel || 'SYNC'} (${Math.round(telemetrySnapshot.batteryLevel * 100)}% Battery)`}
              </div>
              <div style="font-size:0.78rem; color:#cbd5e1;">
                <strong>Codex Discovered:</strong> ${Object.keys(pet.discoveredSpecies || {}).length} / ${Object.keys(ALL_SPECIES).length} Species
              </div>
              <div style="font-size:0.78rem; color:#4ade80;">
                <strong>Care Acceleration Earned:</strong> ${(pet.stageAccelMinutesUsed || 0)} mins shaved off current stage
              </div>
            </div>
          </div>
        `}
      </div>
    `;
}
