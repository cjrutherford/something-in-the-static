import { readFileSync } from 'node:fs';

// Only embed approved thumbnails. Draft artwork and full-size masters stay
// outside the web bundle, including the offline and native builds.
export function approvedPortraits(registry, read = readFileSync) {
  const portraits = {};
  for (const [id, entry] of Object.entries(registry.illustrations)) {
    if (entry.status !== 'approved') continue;
    if (!entry.approvedAt || !/^[a-z0-9_]+$/.test(id) ||
        entry.preview64 !== `art-source/species/${id}/illustration-64.png`) {
      throw new Error(`Missing approval date or unexpected portrait path for ${id}`);
    }
    const data = read(new URL('../' + entry.preview64, import.meta.url));
    portraits[id] = 'data:image/png;base64,' + data.toString('base64');
  }
  return portraits;
}
