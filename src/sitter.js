// A single timetable covers every slot, including pets that are not loaded
// until after the sitter goes home. Closed visits stop at their end time.
const KEY = 'static.sitter';
export function normalizeVisits(raw, now = Date.now()) {
  const visits = [];
  if (!Array.isArray(raw)) return visits;
  for (const pair of raw) {
    if (!Array.isArray(pair)) continue;
    const [start, end] = pair;
    if (!Number.isSafeInteger(start) || start <= 0 || start > now) continue;
    if (end !== null && (!Number.isSafeInteger(end) || end < start || end > now)) continue;
    if (visits.length && start < (visits.at(-1)[1] ?? Infinity)) continue;
    visits.push([start, end]);
  }
  return visits;
}
export function visits() {
  try { return normalizeVisits(JSON.parse(localStorage.getItem(KEY))); } catch { return []; }
}
export function sitterActive() { return visits().at(-1)?.[1] === null; }
export function saveVisits(rows) {
  localStorage.setItem(KEY, JSON.stringify(normalizeVisits(rows)));
}
export function setSitter(enabled, oldestTick, now = Date.now()) {
  const rows = visits().filter(([, end]) => end === null || end > oldestTick);
  const running = rows.at(-1)?.[1] === null;
  if (enabled && !running) rows.push([now, null]);
  if (!enabled && running) rows.at(-1)[1] = now;
  saveVisits(rows);
}
export function careElapsed(start, end, rows = visits()) {
  let ms = end - start;
  for (const [from, to] of rows) {
    ms -= Math.max(0, Math.min(end, to ?? end) - Math.max(start, from));
  }
  return Math.max(0, ms);
}
