import assert from 'node:assert/strict';
import test from 'node:test';
import { Pet } from '../src/pet.js';
import { SANCTUARY_KEY, SAVE_KEY, autoSave, loadSavedPet } from '../src/storage.js';
import { session } from '../src/sync/oauth.js';

const data = new Map();
globalThis.localStorage = {
  getItem: key => data.get(key) ?? null, setItem: (k,v) => data.set(k, String(v)), removeItem: k => data.delete(k)
};
const { snapshot, install, validate, content, BASE } = await import('../src/sync/snapshot.js');
const { synchronizer, firstDownload } = await import('../src/sync/engine.js');

function setup() {
  data.clear();
  const pet = new Pet();
  let row = { accountId: 'one', revision: 0, snapshot: null, recovery: null };
  let writes = 0;
  const auth = { async request(write) {
    if (write) {
      assert.equal(write.baseRevision, row.revision);
      writes++;
      row = { ...row, revision: row.revision + 1, snapshot: write.snapshot,
        recovery: write.preserveCurrent ? row.snapshot : write.recovery || row.recovery };
    }
    return structuredClone(row);
  } };
  const sync = synchronizer(auth, () => false, () => {});
  return { pet, sync, auth, remote: () => row, count: () => writes };
}

test('competing devices, both choices, recovery swap and changed preview', async () => {
  const { pet, sync, remote, count } = setup();
  pet.name = 'Home';
  autoSave(pet);
  assert.equal((await sync()).status, 'current');
  assert.equal(count(), 1);
  remote().revision++;
  remote().snapshot.sanctuary[0].name = 'Away';
  pet.name = 'Here';
  autoSave(pet);
  assert.equal((await sync()).status, 'choose');
  assert.equal(count(), 1);
  remote().revision++;
  assert.equal((await sync('local')).changed, true);
  assert.equal(count(), 1);
  await sync('local');
  assert.equal(remote().recovery.sanctuary[0].name, 'Away');
  assert.equal((await sync('restore')).status, 'installed');
  assert.equal(loadSavedPet().name, 'Away');
  assert.equal(remote().recovery.sanctuary[0].name, 'Here');
  data.delete(BASE);
  pet.name = 'New device';
  autoSave(pet);
  assert.equal((await sync()).status, 'choose');
  await sync('cloud');
  assert.equal(loadSavedPet().name, 'Away');
  assert.equal(remote().recovery.sanctuary[0].name, 'New device');
});

test('clean return downloads, ignores timer drift, protects different accounts and active runs', async () => {
  const { sync, remote, count, auth } = setup();
  await sync();
  const pets = JSON.parse(data.get(SANCTUARY_KEY));
  pets[0].lastSimTimestamp += 15000;
  data.set(SANCTUARY_KEY, JSON.stringify(pets));
  remote().revision++;
  remote().snapshot.sanctuary[0].eggWarmthTaps = 8;
  assert.equal((await synchronizer(auth, () => true)()).status, 'paused');
  assert.equal((await sync()).status, 'installed');
  assert.equal(loadSavedPet().eggWarmthTaps, 8);
  remote().accountId = 'another';
  remote().revision = 0;
  remote().snapshot = null;
  assert.equal((await sync()).status, 'choose');
  assert.equal(count(), 1);
});

test('rejects malformed snapshots, rolls back failed writes and excludes local secrets', () => {
  setup();
  data.set('trustedPeers', 'private-data');
  const save = snapshot();
  assert.ok(!content(save).includes('private-data'));
  assert.throws(() => validate({ ...save, activeSlot: 4 }));
  assert.throws(() => validate({ ...save, schema: 2 }));
  assert.throws(() => validate({ ...save, sanctuary: [] }));
  save.sanctuary[0].name = '<script>';
  assert.throws(() => install(save, {}));
  save.sanctuary[0].name = 'New';
  const before = new Map(data);
  const original = localStorage.setItem;
  localStorage.setItem = (k,v) => {
    if (k === SAVE_KEY) { localStorage.setItem = original; throw Error('quota'); }
    original(k,v);
  };
  assert.throws(() => install(save, {}), /quota/);
  assert.deepEqual(data, before);
});

test('PKCE state, replay prevention, rotating refresh, revocation and bearer-only requests', async t => {
  const store = new Map();
  let url, forwarded, calls = 0;
  const web = { location: { origin: 'https://example.test', pathname: '/play.html',
    href: 'https://example.test/play.html', assign: value => { url = new URL(value); } },
    sessionStorage: { getItem: k => store.get(k), setItem: (k,v) => store.set(k,v) } };
  const native = { read: () => ({ value: store.get('native') }), write: x => store.set('native', x.value),
    open: ({ url }) => web.location.assign(url), addListener: (_, fn) => { forwarded = fn; } };
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = async (endpoint, init) => {
    assert.equal(init.credentials, 'omit');
    if (endpoint.endsWith('/token')) {
      calls++;
      if (calls === 1) {
        const verifier = init.body.get('code_verifier');
        const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
        assert.equal(Buffer.from(hash).toString('base64url'), url.searchParams.get('code_challenge'));
      } else assert.equal(init.body.get('refresh_token'), 'refresh1');
      return Response.json({ access_token: 'access' + calls, refresh_token: 'refresh' + calls,
        expires_in: 900, scope: 'something-in-the-static' });
    }
    if (endpoint.endsWith('/revoke')) assert.equal(init.body.get('token'), 'refresh2');
    else assert.equal(init.headers.Authorization, 'Bearer access2');
    return Response.json({});
  };
  const auth = session(native, web);
  await auth.init(fn => fn());
  await auth.login();
  const redirect = url.searchParams.get('redirect_uri') + '?code=one&state=';
  await assert.rejects(forwarded({ url: redirect + 'wrong' }));
  const valid = { url: redirect + url.searchParams.get('state') };
  await forwarded(valid);
  await assert.rejects(forwarded(valid));
  assert.equal(calls, 1);
  assert.ok(!store.get('native').includes('access1'));
  const resumed = session(native, web);
  await resumed.init(fn => fn());
  await resumed.request();
  await resumed.logout();
  assert.equal(resumed.connected, false);
  assert.equal(calls, 2);
  assert.equal(store.get('native'), '{}');
});

test('all slots, settings and shared progress round trip without peer trust or permissions', async () => {
  const { pet, sync, remote } = setup();
  pet.inventory.meat = 17;
  pet.battlesWon = 7;
  autoSave(pet);
  const first = JSON.parse(data.get(SANCTUARY_KEY))[0];
  data.set(SANCTUARY_KEY, JSON.stringify([first, { ...first, name: 'Iris', speciesId: 'egg_astral' }]));
  data.set('AETHERIA_ACTIVE_SLOT', '1');
  data.set('AETHERIA_KEYMAP', JSON.stringify({ btnA: 'F1', btnB: 'F2', btnC: 'F3' }));
  data.set('static.audio', JSON.stringify({ muted: true, music: false, haptics: false, track: 1 }));
  data.set('AETHERIA_BOUTIQUE_DATA', JSON.stringify({ aetherGems: 123 }));
  data.set('static.sitter', JSON.stringify([[Date.now() - 500, null]]));
  data.set('AETHERIA_CODEX_UNLOCKED', JSON.stringify({ egg_solar: true, egg_astral: true }));
  await sync();
  assert.equal(remote().snapshot.sanctuary.length, 2);
  data.clear();
  new Pet();
  data.set('trustedPeers', 'private');
  data.set('notifications', 'off');
  await sync();
  await sync('cloud');
  const restored = snapshot();
  assert.equal(restored.activeSlot, 1);
  assert.equal(loadSavedPet().name, 'Iris');
  assert.equal(restored.sanctuary[0].inventory.meat, 17);
  assert.equal(restored.sanctuary[0].battlesWon, 7);
  assert.equal(restored.settings.muted, true);
  assert.equal(restored.settings.keyMap.btnA, 'F1');
  assert.equal(restored.sitterVisits.length, 1);
  assert.equal(restored.boutique.aetherGems, 123);
  assert.equal(restored.codex.egg_astral, true);
  assert.equal(data.get('trustedPeers'), 'private');
  assert.equal(data.get('notifications'), 'off');
});

test('offline progress survives a stale write and changes during an in-flight replacement', async () => {
  const { sync, auth, pet, remote } = setup();
  await sync();
  const base = data.get(BASE);
  pet.name = 'Offline';
  autoSave(pet);
  const offline = synchronizer({ request: async () => { throw Error('offline'); } }, () => false);
  await assert.rejects(offline(), /offline/);
  const contender = synchronizer({ request: async write => {
    if (write) {
      remote().revision++;
      remote().snapshot.sanctuary[0].name = 'Other';
      throw Object.assign(Error('stale'), { status: 409 });
    }
    return auth.request();
  } }, () => false);
  await assert.rejects(contender(), { status: 409 });
  assert.equal(data.get(BASE), base);
  const racing = synchronizer({ request: async write => {
    const row = await auth.request(write);
    if (write) { pet.name = 'Changed'; autoSave(pet); }
    return row;
  } }, () => false, () => assert.fail('unexpected reload'));
  assert.equal((await racing()).status, 'choose');
  assert.equal((await racing('cloud')).status, 'retry');
  assert.equal(loadSavedPet().name, 'Changed');
  assert.equal(remote().recovery.sanctuary[0].name, 'Offline');
  assert.equal((await racing()).status, 'choose');
});

test('web removes callback parameters, renews an expired access token and disconnects on invalid refresh', async t => {
  const origin = 'https://cjrutherford.github.io';
  const pathname = '/something-in-the-static/play.html';
  const redirect = origin + pathname;
  const tab = new Map();
  let authorization;
  const web = { location: { origin, pathname, href: redirect, assign: url => { authorization = new URL(url); } },
    history: { replaceState(_, title, url) { web.location.href = url; } },
    sessionStorage: { getItem: k => tab.get(k), setItem: (k,v) => tab.set(k,v) } };
  await session(null, web).login();
  const params = authorization.searchParams;
  assert.equal(params.get('redirect_uri'), redirect);
  assert.equal(params.get('client_id'), 'something-in-the-static');
  assert.equal(params.get('code_challenge_method'), 'S256');
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  let refresh = 0;
  globalThis.fetch = async (endpoint, options) => {
    assert.equal(web.location.href, redirect);
    if (endpoint.endsWith('/sanctuary')) return new Response('', { status: 401 });
    if (options.body.get('grant_type') === 'refresh_token') {
      refresh++;
      return Response.json({ error: 'invalid_grant' }, { status: 400 });
    }
    return Response.json({ scope: 'something-in-the-static', access_token: 'old', refresh_token: 'r', expires_in: 900 });
  };
  web.location.href = redirect + '?code=once&state=' + params.get('state');
  const auth = session(null, web);
  await auth.init();
  assert.equal(auth.connected, true);
  await assert.rejects(auth.request(), /Sign-in failed/);
  assert.equal(auth.connected, false);
  assert.equal(refresh, 1);
  assert.deepEqual([...tab.values()], ['{}']);
});

test('first sign-in downloads before making an egg and never replaces a concurrent local start', async () => {
  const { sync, auth, count, pet } = setup();
  pet.name = 'Iris';
  autoSave(pet);
  await sync();
  data.clear();
  await firstDownload(auth, () => false);
  assert.equal(loadSavedPet().name, 'Iris');
  assert.equal(JSON.parse(data.get(BASE)).revision, 1);
  assert.equal((await sync()).status, 'current');
  assert.equal(count(), 1);
  data.clear();
  await firstDownload(auth, () => { new Pet(); return true; });
  assert.equal(loadSavedPet().name, 'Nova');
  assert.equal(data.has(BASE), false);
  assert.equal((await sync()).status, 'choose');
});

test('empty and unavailable accounts never create a local placeholder during sign-in', async () => {
  const { auth, count } = setup();
  data.clear();
  await firstDownload(auth, () => false);
  await assert.rejects(firstDownload({ request: async () => { throw Error('offline'); } }, () => false));
  assert.equal(count(), 0);
  assert.equal(data.size, 0);
});


test('account choice survives reload and resolves later conflicts with the latest account revision', async () => {
  const { sync, auth, pet, remote, count } = setup();
  await sync();
  remote().revision++;
  remote().snapshot.sanctuary[0].name = 'Account';
  pet.name = 'Device';
  autoSave(pet);
  assert.equal((await sync()).status, 'choose');
  assert.equal((await sync('cloud')).status, 'installed');
  let writes = count();
  for (const name of ['Newest', 'Newest again']) {
    const local = loadSavedPet();
    local.name = 'Catch-up changes';
    autoSave(local);
    remote().revision++;
    remote().snapshot.sanctuary[0].name = name;
    const reopened = synchronizer(auth, () => false, () => {});
    assert.equal((await reopened()).status, 'installed');
    assert.equal(loadSavedPet().name, name);
    assert.equal(count(), ++writes, 'preserve displaced progress before replacing it');
    assert.equal(remote().recovery.sanctuary[0].name, 'Catch-up changes');
  }
  const local = loadSavedPet();
  local.name = 'New play';
  autoSave(local);
  assert.equal((await synchronizer(auth, () => false)()).status, 'current');
  assert.equal(remote().snapshot.sanctuary[0].name, 'New play');
  remote().accountId = 'different';
  remote().revision++;
  remote().snapshot.sanctuary[0].name = 'Other account';
  assert.equal((await synchronizer(auth, () => false)()).status, 'choose');
});


test('remembered account preference never bypasses the A to B to A account-switch choice', async () => {
  const { sync, auth, pet, remote } = setup();
  await sync();
  remote().revision++;
  pet.name = 'Local branch';
  autoSave(pet);
  await sync();
  await sync('cloud');
  remote().accountId = 'two';
  remote().snapshot.sanctuary[0].name = 'Account B';
  remote().revision++;
  const switched = synchronizer(auth, () => false, () => {});
  assert.equal((await switched()).status, 'choose');
  await switched('local');
  remote().accountId = 'one';
  remote().revision++;
  remote().snapshot.sanctuary[0].name = 'Account A';
  assert.equal((await synchronizer(auth, () => false)()).status, 'choose');
  assert.notEqual(loadSavedPet().name, 'Account A');
});
