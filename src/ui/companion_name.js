export const MAX_COMPANION_NAME_LENGTH = 24;

// Names are rendered into innerHTML in several HUD surfaces, so this mirrors
// the storage boundary: drop markup first, then any remaining quoting that
// could break an attribute or template.
export function sanitizeCompanionName(raw) {
  return String(raw ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>"'`]/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_COMPANION_NAME_LENGTH);
}
