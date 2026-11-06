import { escapeHtml } from './overlays.js';

// Desktop cockpit rails: live habitat readings + a persistent action log.
export class HabitatRails {
  constructor({ doc = typeof document !== 'undefined' ? document : null } = {}) {
    this.doc = doc;
    this.entries = [
      { t: new Date(), m: 'Sanctuary link established' },
      { t: new Date(), m: 'Awaiting tamer input' }
    ];
    this.renderLog();
  }

  setVisible(visible) {
    if (!this.doc) return;
    const left = this.doc.getElementById('habitatTelemetryRail');
    const log = this.doc.getElementById('habitatLogRail');
    if (left) left.style.display = visible ? 'flex' : 'none';
    if (log) log.style.display = visible ? 'flex' : 'none';
  }

  update(pet, forecast, env, snapshot = {}) {
    if (!this.doc || !pet) return;
    const set = (id, text) => {
      const el = this.doc.getElementById(id);
      if (el) el.textContent = text;
    };

    set('railStage', String(pet.species?.stage || 'EGG').toUpperCase());
    set('railElement', String(pet.species?.element || 'FIRE').toUpperCase());
    set('railBond', `LV.${pet.tamerBondLevel || 1}`);
    set('railCircadian', env?.circadianLabel || 'SYNC');

    const battery = Math.round((snapshot.batteryLevel ?? 1) * 100);
    set('railHost', snapshot.isCharging ? '⚡ AC' : `🔋 ${battery}%`);
    set('railEpochPct', `${forecast?.epochProgressPct || 0}%`);
    set('railFoot', forecast?.canEvolveNow ? 'ASCENSION READY' : 'SECTOR 07 // ONLINE');

    const fill = this.doc.getElementById('railEpochFill');
    if (fill) fill.style.width = `${forecast?.epochProgressPct || 0}%`;
  }

  push(message) {
    const clean = String(message ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
    if (!clean) return;
    this.entries.unshift({ t: new Date(), m: clean });
    if (this.entries.length > 6) this.entries.length = 6;
    this.renderLog();
  }

  renderLog() {
    if (!this.doc) return;
    const lines = this.doc.getElementById('habitatLogLines');
    if (!lines) return;
    lines.innerHTML = this.entries.map((entry) => {
      const time = entry.t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      return `<div class="rail-log-line"><span class="rail-log-time">${time}</span><span>${escapeHtml(entry.m)}</span></div>`;
    }).join('');
  }
}
