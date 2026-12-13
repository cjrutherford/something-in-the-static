import { journalEntries } from '../journal.js';
import { escapeHtml } from './overlays.js';

export function journalMarkup(pet) {
  const entries = journalEntries(pet);
  if (!entries.length) return '';
  return `<details class="codex-egg-origins">
    <summary class="codex-egg-origins-title">Life with ${escapeHtml(pet.name)} · ${entries.length} ${entries.length === 1 ? 'memory' : 'memories'}</summary>
    <dl>${entries.map(([title, text]) => `<dt><strong>${escapeHtml(title)}</strong></dt><dd>${escapeHtml(text)}</dd>`).join('')}</dl>
  </details>`;
}
