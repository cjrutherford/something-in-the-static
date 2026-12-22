// Bounded season discovery records. Kept in its own module so both the Pet
// runtime and the save sanitiser share one shape without importing each other.

const MAX_KEYS = 256;
const MAX_ID_LENGTH = 64;
const ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;

export function emptySeasonRecords() {
  return { wardens: {}, lore: {}, challenges: {} };
}

function normalizeBucket(value) {
  const out = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  let count = 0;
  for (const [key, flag] of Object.entries(value)) {
    if (count >= MAX_KEYS) break;
    if (typeof key !== 'string' || key.length > MAX_ID_LENGTH || !ID_RE.test(key)) continue;
    if (flag !== true) continue;
    out[key] = true;
    count += 1;
  }
  return out;
}

export function normalizeSeasonRecords(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return emptySeasonRecords();
  return {
    wardens: normalizeBucket(value.wardens),
    lore: normalizeBucket(value.lore),
    challenges: normalizeBucket(value.challenges)
  };
}

export function hasRecord(records, bucket, id) {
  return records?.[bucket]?.[id] === true;
}

export function setRecord(records, bucket, id) {
  if (!records || !ID_RE.test(String(id || ''))) return false;
  if (!records[bucket] || typeof records[bucket] !== 'object') records[bucket] = {};
  if (records[bucket][id] === true) return false;
  records[bucket][id] = true;
  return true;
}
