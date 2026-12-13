import manifest from '../../content/seasons/s1-far-harmonics.json' with { type: 'json' };
import { WARDEN_DOSSIERS } from '../lore.js';
import { SEASON_CHALLENGES } from '../seasons.js';

// Demotion suppresses new promotions, never what a companion already earned.
// Development builds keep the sealed preview available for editorial review.
export function seasonArchive(pet, season = manifest, preview = import.meta.env?.DEV) {
  const announced = season.status === 'active' || (preview && season.status === 'draft');
  const earned = (bucket, id) => pet.hasSeasonRecord(bucket, id);
  const dossiers = WARDEN_DOSSIERS.filter(d => season.loreEntryIds.includes(d.id) &&
    (announced || earned('lore', d.id)));
  const challenges = season.challengeIds.filter(id => announced || earned('challenges', id));
  if (!dossiers.length && !challenges.length) return '';
  return `
    <section class="codex-egg-origins" aria-labelledby="wardenDossiersTitle">
      <h2 class="codex-egg-origins-title" id="wardenDossiersTitle">Warden dossiers · ${season.title}</h2>
      <div class="codex-egg-origins-grid">
        ${dossiers.map(d => {
          const unlocked = earned('lore', d.id);
          return `<article class="codex-egg-theory" data-dossier="${d.id}">
            <h3>${unlocked ? d.title : 'Sealed dossier'}</h3>
            <p>${unlocked ? d.summary : d.requirement}</p>
            ${unlocked ? `<blockquote>${d.quote}</blockquote>` : ''}
          </article>`;
        }).join('')}
      </div>
      ${challenges.map(id => {
        const challenge = SEASON_CHALLENGES[id];
        return `<p class="codex-egg-origins-note">${challenge.name} · ${earned('challenges', id)
          ? 'Challenge cleared' : challenge.description}</p>`;
      }).join('')}
    </section>`;
}
