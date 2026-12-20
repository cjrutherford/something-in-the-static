import { BASE, snapshot, content, digest, validate, install } from './snapshot.js';

// A timer heartbeat alone isn't a second branch of play. Actual stat changes,
// care, evolution, inventory and every shared preference still participate.
export function progress(save) {
  return content({ ...save, driftfall: { ...save.driftfall, lastScanAt: 0 },
    sanctuary: save.sanctuary.map(pet => Object.fromEntries(Object.entries(pet)
      .filter(([key]) => key !== 'ageDays' && key !== 'lastSimTimestamp' && !key.endsWith('AccumMs')))) });
}

export function decide(base, remote, hash, same) {
  if (same) return 'current';
  if (base && base.accountId !== remote.accountId) return 'choose';
  if (!remote.snapshot) return base ? 'choose' : 'upload';
  if (!base) return 'choose';
  if (base.hash === hash) return base.revision === remote.revision ? 'current' : 'download';
  return base.revision === remote.revision ? 'upload' : 'choose';
}

function checkRemote(row) {
  if (!row?.accountId || typeof row.accountId !== 'string' || !Number.isSafeInteger(row.revision) ||
    row.revision < 0 || (row.revision === 0) !== (row.snapshot === null)) throw new Error('Invalid revision');
  if (row.snapshot !== null) validate(row.snapshot);
  if (row.recovery !== null) validate(row.recovery);
  return row;
}

// A first sign-in only reads the account. If another tab has started playing
// while the request was in flight, normal reconciliation owns the decision.
export async function firstDownload(auth, existingSave) {
  const row = checkRemote(await auth.request());
  if (!row.snapshot) return;
  const hash = await digest(progress(row.snapshot));
  if (!existingSave()) install(row.snapshot, { accountId: row.accountId, revision: row.revision, hash });
}

export function synchronizer(auth, blocked, reload = () => window.location.reload(), boot) {
  let shown;
  return async function sync(choice) {
    if (blocked()) return { status: 'paused' };
    const remote = checkRemote(await auth.request());
    const local = snapshot();
    local.savedAt = Math.max(...local.sanctuary.map(p => p.lastSimTimestamp || p.birthTimestamp));
    const before = content(local);
    const hash = await digest(progress(local));
    const base = JSON.parse(localStorage.getItem(BASE));
    // Simulating a long absence on launch can produce hunger or a discovery.
    // If this device was clean before catch-up and nobody has played since,
    // apply the newer account save and let the game simulate that one instead.
    const cleanReturn = boot && base && base.revision < remote.revision &&
      boot.after === progress(local) && await digest(boot.before) === base.hash;
    let action = decide(base, remote, cleanReturn ? base.hash : hash,
      remote.snapshot && progress(remote.snapshot) === progress(local));
    // Keep the player's resolution on this device, scoped to the signed-in account.
    const preferenceKey = `static.sync.preferAccount.${encodeURIComponent(remote.accountId)}`;
    const preferAccount = action === 'choose' && base?.accountId === remote.accountId &&
      remote.snapshot && localStorage.getItem(preferenceKey) === 'true';
    if (preferAccount) {
      action = 'download';
    }
    boot = null;
    const preview = { local, remote, status: action === 'choose' ? 'choose' : 'current' };
    const validChoice = shown && shown.remote.accountId === remote.accountId &&
      shown.remote.revision === remote.revision && progress(shown.local) === progress(local);
    shown = preview;
    if (choice && !validChoice) return { ...preview, changed: true };
    if (!choice && action === 'choose') return preview;
    if (choice === 'restore' && (action !== 'current' || !remote.recovery)) return preview;
    if (blocked() || content(snapshot()) !== before) return { status: 'retry' };

    // Use the same revision-checked recovery write as an explicit account choice.
    if (!choice && preferAccount) choice = 'cloud';
    let row = remote;
    const takeRemote = choice === 'cloud' || (!choice && action === 'download');
    const restore = choice === 'restore';
    if (choice || action === 'upload') {
      const write = { baseRevision: remote.revision, snapshot: local };
      if (choice === 'cloud') Object.assign(write, { snapshot: remote.snapshot, recovery: local });
      else if (restore) Object.assign(write, { snapshot: remote.recovery, preserveCurrent: true });
      else if (choice === 'local' && remote.snapshot) write.preserveCurrent = true;
      row = checkRemote(await auth.request(write));
      if (row.accountId !== remote.accountId || row.revision !== remote.revision + 1 ||
        content(row.snapshot) !== content(write.snapshot)) throw new Error('Unexpected sync response');
    }
    const baseline = { accountId: row.accountId, revision: row.revision, hash };
    if (takeRemote || restore) {
      baseline.hash = await digest(progress(row.snapshot));
      if (blocked() || content(snapshot()) !== before) return { status: 'retry' };
      install(row.snapshot, baseline);
      if (choice === 'cloud') localStorage.setItem(preferenceKey, 'true');
      reload();
      return { status: 'installed' };
    }
    localStorage.setItem(BASE, JSON.stringify(baseline));
    if (choice === 'local') localStorage.removeItem(preferenceKey);
    shown = { local, remote: row, status: 'current' };
    return shown;
  };
}
