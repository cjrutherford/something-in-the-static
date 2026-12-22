import test from 'node:test';
import assert from 'node:assert/strict';

import {
  UPDATE_CACHE_KEY,
  UPDATE_TTL_MS,
  GITHUB_RELEASES_LATEST_URL,
  RELEASES_PAGE_URL,
  currentAppVersion,
  runtimeTarget,
  parseSemver,
  compareSemver,
  selectReleaseAction,
  isLoopbackHost,
  readUpdateCache,
  dismissUpdate,
  checkForUpdates,
  watchServiceWorkerUpdate
} from '../src/updates.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    dump() {
      return Object.fromEntries(map);
    }
  };
}

function makeResponse({ status = 200, ok = status >= 200 && status < 300, jsonData = null, headers = {} } = {}) {
  const lowered = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    status,
    ok,
    headers: {
      get(name) {
        return lowered.get(String(name).toLowerCase()) ?? null;
      }
    },
    async json() {
      if (jsonData instanceof Error) throw jsonData;
      return jsonData;
    }
  };
}

test('exports expected update engine constants', () => {
  assert.equal(UPDATE_CACHE_KEY, 'aetheria_update_check_v1');
  assert.equal(UPDATE_TTL_MS, 6 * 60 * 60 * 1000);
  assert.equal(
    GITHUB_RELEASES_LATEST_URL,
    'https://api.github.com/repos/cjrutherford/something-in-the-static/releases/latest'
  );
  assert.equal(
    RELEASES_PAGE_URL,
    'https://github.com/cjrutherford/something-in-the-static/releases'
  );
});

test('currentAppVersion returns injected __APP_VERSION__ or falls back to 0.0.0', () => {
  const hadProp = Object.prototype.hasOwnProperty.call(globalThis, '__APP_VERSION__');
  const prev = globalThis.__APP_VERSION__;
  try {
    delete globalThis.__APP_VERSION__;
    assert.equal(currentAppVersion(), '0.0.0');

    globalThis.__APP_VERSION__ = '';
    assert.equal(currentAppVersion(), '0.0.0');

    globalThis.__APP_VERSION__ = '1.2.1';
    assert.equal(currentAppVersion(), '1.2.1');
  } finally {
    if (hadProp) globalThis.__APP_VERSION__ = prev;
    else delete globalThis.__APP_VERSION__;
  }
});

test('runtimeTarget detects android, desktop, and web cleanly', () => {
  assert.equal(runtimeTarget(), 'web');
  assert.equal(runtimeTarget({ nativePlatformFn: () => 'android', win: {} }), 'android');
  assert.equal(runtimeTarget({ nativePlatformFn: () => 'android', win: { desktopPet: {} } }), 'android');
  assert.equal(runtimeTarget({ nativePlatformFn: () => 'web', win: { desktopPet: { open: true } } }), 'desktop');
  assert.equal(runtimeTarget({ nativePlatformFn: () => 'web', win: {} }), 'web');
  assert.equal(runtimeTarget({ nativePlatformFn: () => 'web', win: null }), 'web');
});

test('parseSemver and compareSemver handle prefixes, suffixes, numeric order, and invalid inputs', () => {
  assert.deepEqual(parseSemver('1.2.3'), [1, 2, 3]);
  assert.deepEqual(parseSemver('v1.2.3'), [1, 2, 3]);
  assert.deepEqual(parseSemver('V10.20.30-beta.1+build.42'), [10, 20, 30]);
  assert.deepEqual(parseSemver('  v0.9.1+abc  '), [0, 9, 1]);

  for (const invalid of ['', '1.2', '1.2.3.4', 'abc', 'v1.2.x', null, undefined, 123, {}]) {
    assert.equal(parseSemver(invalid), null, `expected null for ${String(invalid)}`);
  }

  assert.equal(compareSemver('1.10.0', '1.2.0'), 1);
  assert.equal(compareSemver('1.2.0', '1.10.0'), -1);
  assert.equal(compareSemver('v2.0.0', '1.99.99'), 1);
  assert.equal(compareSemver('1.2.3', 'V1.2.3'), 0);
  assert.equal(compareSemver('1.2.3-rc.1', '1.2.3+meta'), 0);
  assert.equal(compareSemver('1.2.4-alpha', '1.2.3'), 1);
  assert.equal(compareSemver('invalid', '1.0.0'), 0);
  assert.equal(compareSemver('1.0.0', 'invalid'), 0);
  assert.equal(compareSemver(null, undefined), 0);
});

test('selectReleaseAction picks signed Android APK and rejects unsafe URLs', () => {
  const release = {
    html_url: 'https://github.com/cjrutherford/something-in-the-static/releases/tag/v1.3.0',
    assets: [
      {
        name: 'SomethingInTheStatic-1.3.0-debug.apk',
        browser_download_url: 'https://github.com/cjrutherford/something-in-the-static/releases/download/v1.3.0/SomethingInTheStatic-1.3.0-debug.apk'
      },
      {
        name: 'SomethingInTheStatic-1.3.0-unsigned.apk',
        browser_download_url: 'https://github.com/cjrutherford/something-in-the-static/releases/download/v1.3.0/SomethingInTheStatic-1.3.0-unsigned.apk'
      },
      {
        name: 'SomethingInTheStatic-1.3.0-x86_64.AppImage',
        browser_download_url: 'https://github.com/cjrutherford/something-in-the-static/releases/download/v1.3.0/SomethingInTheStatic-1.3.0-x86_64.AppImage'
      },
      {
        name: 'SomethingInTheStatic-1.3.0.apk',
        browser_download_url: 'https://github.com/cjrutherford/something-in-the-static/releases/download/v1.3.0/SomethingInTheStatic-1.3.0.apk'
      }
    ]
  };

  assert.deepEqual(selectReleaseAction(release, 'android'), {
    label: 'DOWNLOAD APK',
    url: 'https://github.com/cjrutherford/something-in-the-static/releases/download/v1.3.0/SomethingInTheStatic-1.3.0.apk'
  });

  // Falls back to https html_url when only unsigned/debug or unsafe APK URLs exist
  const onlyUnsignedOrUnsafe = {
    html_url: 'https://github.com/cjrutherford/something-in-the-static/releases/tag/v1.3.0',
    assets: [
      {
        name: 'SomethingInTheStatic-1.3.0-unsigned.apk',
        browser_download_url: 'https://github.com/example/unsigned.apk'
      },
      {
        name: 'SomethingInTheStatic-1.3.0.apk',
        browser_download_url: 'javascript:alert(1)'
      },
      {
        name: 'SomethingInTheStatic-1.3.0-alt.apk',
        browser_download_url: 'http://insecure.example/app.apk'
      }
    ]
  };
  assert.deepEqual(selectReleaseAction(onlyUnsignedOrUnsafe, 'android'), {
    label: 'DOWNLOAD APK',
    url: 'https://github.com/cjrutherford/something-in-the-static/releases/tag/v1.3.0'
  });

  // Falls back to RELEASES_PAGE_URL when both asset and html_url are unsafe
  const allUnsafe = {
    html_url: 'javascript:void(0)',
    assets: [
      {
        name: 'SomethingInTheStatic-1.3.0.apk',
        browser_download_url: 'data:text/html,evil'
      }
    ]
  };
  assert.deepEqual(selectReleaseAction(allUnsafe, 'android'), {
    label: 'DOWNLOAD APK',
    url: RELEASES_PAGE_URL
  });
});

test('selectReleaseAction handles desktop and web targets safely', () => {
  assert.deepEqual(
    selectReleaseAction({ html_url: 'https://github.com/cjrutherford/something-in-the-static/releases/tag/v1.4.0' }, 'desktop'),
    {
      label: 'VIEW RELEASE',
      url: 'https://github.com/cjrutherford/something-in-the-static/releases/tag/v1.4.0'
    }
  );
  assert.deepEqual(
    selectReleaseAction({ html_url: 'javascript:alert(1)' }, 'desktop'),
    {
      label: 'VIEW RELEASE',
      url: RELEASES_PAGE_URL
    }
  );
  assert.deepEqual(
    selectReleaseAction({ html_url: 'http://github.com/insecure' }, 'desktop'),
    {
      label: 'VIEW RELEASE',
      url: RELEASES_PAGE_URL
    }
  );
  assert.deepEqual(
    selectReleaseAction(null, 'web'),
    {
      label: 'RELOAD',
      url: null,
      reload: true
    }
  );
});

test('isLoopbackHost matches localhost, 127.0.0.1, IPv6 loopback, and *.localhost', () => {
  for (const host of ['localhost', 'LOCALHOST', '127.0.0.1', '[::1]', '::1', 'app.localhost', 'a.b.localhost']) {
    assert.equal(isLoopbackHost(host), true, `expected loopback for ${host}`);
  }
  for (const host of ['example.com', 'somethinginthestatic.github.io', 'notlocalhost', '.localhost', '127.0.0.2', '', null, undefined]) {
    assert.equal(isLoopbackHost(host), false, `expected non-loopback for ${String(host)}`);
  }
});

test('readUpdateCache and dismissUpdate tolerate corrupt JSON and missing storage', () => {
  const empty = readUpdateCache(null);
  assert.equal(empty.checkedAt, 0);
  assert.equal(empty.latestVersion, null);
  assert.equal(empty.dismissedVersion, null);

  const corruptStorage = createMemoryStorage({ [UPDATE_CACHE_KEY]: '{not-json' });
  assert.equal(readUpdateCache(corruptStorage).latestVersion, null);

  const throwingStorage = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('quota'); }
  };
  assert.equal(readUpdateCache(throwingStorage).checkedAt, 0);
  assert.doesNotThrow(() => dismissUpdate('1.3.0', throwingStorage));

  const storage = createMemoryStorage({
    [UPDATE_CACHE_KEY]: JSON.stringify({
      checkedAt: 1000,
      etag: '"abc"',
      latestVersion: '1.3.0',
      actionLabel: 'DOWNLOAD APK',
      actionUrl: 'https://github.com/example/app.apk',
      dismissedVersion: null
    })
  });
  dismissUpdate('v1.3.0', storage);
  const after = readUpdateCache(storage);
  assert.equal(after.dismissedVersion, '1.3.0');
  assert.equal(after.etag, '"abc"');
  assert.equal(after.checkedAt, 1000);
  assert.equal(after.actionUrl, 'https://github.com/example/app.apk');

  // Poisoned non-https actionUrl in storage is sanitized out
  const poisonedStorage = createMemoryStorage({
    [UPDATE_CACHE_KEY]: JSON.stringify({
      checkedAt: 2000,
      latestVersion: '1.3.0',
      actionUrl: 'javascript:alert(1)'
    })
  });
  assert.equal(readUpdateCache(poisonedStorage).actionUrl, null);
});

test('checkForUpdates skips loopback unless forced and reports offline without fetching', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return makeResponse({ jsonData: { version: '1.3.0' } });
  };
  const storage = createMemoryStorage();

  const skipped = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'web',
    hostname: 'localhost',
    online: true,
    fetchImpl,
    storage,
    now: 10_000
  });
  assert.deepEqual(skipped, { status: 'skipped', reason: 'loopback', currentVersion: '1.2.1' });
  assert.equal(calls, 0);

  const forced = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'web',
    hostname: '127.0.0.1',
    online: true,
    force: true,
    fetchImpl,
    storage,
    now: 10_000
  });
  assert.equal(forced.status, 'available');
  assert.equal(forced.latestVersion, '1.3.0');
  assert.equal(calls, 1);

  const offline = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'web',
    hostname: 'play.example.com',
    online: false,
    force: true,
    fetchImpl,
    storage,
    now: 20_000
  });
  assert.deepEqual(offline, { status: 'offline', currentVersion: '1.2.1' });
  assert.equal(calls, 1);
});

test('checkForUpdates checks web version.json, respects 6h TTL cache, and handles dismiss', async () => {
  const storage = createMemoryStorage();
  const requests = [];
  let remoteVersion = '1.3.0';
  const fetchImpl = async (url, init) => {
    requests.push({ url, init });
    return makeResponse({ jsonData: { version: remoteVersion } });
  };

  const t0 = 1_000_000;
  const first = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'web',
    hostname: 'play.example.com',
    online: true,
    fetchImpl,
    storage,
    now: t0
  });
  assert.equal(first.status, 'available');
  assert.equal(first.latestVersion, '1.3.0');
  assert.equal(first.actionLabel, 'RELOAD');
  assert.equal(first.actionUrl, null);
  assert.equal(first.reload, true);
  assert.equal(first.cached, false);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, './version.json');
  assert.equal(requests[0].init.cache, 'no-store');
  assert.equal(requests[0].init.credentials, 'same-origin');

  // Within 6h TTL: uses cache, no network call
  const cached = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'web',
    hostname: 'play.example.com',
    online: true,
    fetchImpl,
    storage,
    now: t0 + UPDATE_TTL_MS - 1
  });
  assert.equal(cached.status, 'available');
  assert.equal(cached.cached, true);
  assert.equal(cached.reload, true);
  assert.equal(requests.length, 1);

  // Dismiss 1.3.0 -> cached check returns dismissed
  dismissUpdate('1.3.0', storage);
  const dismissedCached = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'web',
    hostname: 'play.example.com',
    online: true,
    fetchImpl,
    storage,
    now: t0 + 1000
  });
  assert.equal(dismissedCached.status, 'dismissed');
  assert.equal(dismissedCached.cached, true);
  assert.equal(requests.length, 1);

  // After 6h TTL, same version stays dismissed
  const dismissedRefetched = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'web',
    hostname: 'play.example.com',
    online: true,
    fetchImpl,
    storage,
    now: t0 + UPDATE_TTL_MS
  });
  assert.equal(dismissedRefetched.status, 'dismissed');
  assert.equal(dismissedRefetched.cached, false);
  assert.equal(requests.length, 2);

  // Force check bypasses & clears dismiss for same version
  const forcedSame = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'web',
    hostname: 'play.example.com',
    online: true,
    force: true,
    fetchImpl,
    storage,
    now: t0 + UPDATE_TTL_MS + 500
  });
  assert.equal(forcedSame.status, 'available');
  assert.equal(readUpdateCache(storage).dismissedVersion, null);
  assert.equal(requests.length, 3);

  // Dismiss 1.3.0 again, then release 1.4.0 after TTL -> resurfaces as available
  dismissUpdate('1.3.0', storage);
  remoteVersion = '1.4.0';
  const newer = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'web',
    hostname: 'play.example.com',
    online: true,
    fetchImpl,
    storage,
    now: t0 + UPDATE_TTL_MS * 2 + 1000
  });
  assert.equal(newer.status, 'available');
  assert.equal(newer.latestVersion, '1.4.0');
  assert.equal(readUpdateCache(storage).dismissedVersion, null);

  // Already running 1.4.0 -> cached check reports up-to-date
  const upToDate = await checkForUpdates({
    currentVersion: '1.4.0',
    target: 'web',
    hostname: 'play.example.com',
    online: true,
    fetchImpl,
    storage,
    now: t0 + UPDATE_TTL_MS * 2 + 2000
  });
  assert.equal(upToDate.status, 'up-to-date');
  assert.equal(upToDate.cached, true);
});

test('checkForUpdates handles Android/Desktop GitHub releases and 304 ETag reuse', async () => {
  const storage = createMemoryStorage();
  const requests = [];
  let mode = '200';
  const fetchImpl = async (url, init) => {
    requests.push({ url, init });
    if (mode === '304') {
      return makeResponse({ status: 304, ok: false });
    }
    return makeResponse({
      status: 200,
      headers: { ETag: 'W/"rel-130"' },
      jsonData: {
        tag_name: 'v1.3.0',
        html_url: 'https://github.com/cjrutherford/something-in-the-static/releases/tag/v1.3.0',
        assets: [
          {
            name: 'SomethingInTheStatic-1.3.0-unsigned.apk',
            browser_download_url: 'https://github.com/cjrutherford/something-in-the-static/releases/download/v1.3.0/SomethingInTheStatic-1.3.0-unsigned.apk'
          },
          {
            name: 'SomethingInTheStatic-1.3.0.apk',
            browser_download_url: 'https://github.com/cjrutherford/something-in-the-static/releases/download/v1.3.0/SomethingInTheStatic-1.3.0.apk'
          }
        ]
      }
    });
  };

  const t0 = 5_000_000;
  const androidRes = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'android',
    hostname: 'appassets.androidplatform.net',
    online: true,
    fetchImpl,
    storage,
    now: t0
  });

  assert.equal(androidRes.status, 'available');
  assert.equal(androidRes.latestVersion, '1.3.0');
  assert.equal(androidRes.actionLabel, 'DOWNLOAD APK');
  assert.equal(
    androidRes.actionUrl,
    'https://github.com/cjrutherford/something-in-the-static/releases/download/v1.3.0/SomethingInTheStatic-1.3.0.apk'
  );
  assert.equal(androidRes.reload, false);
  assert.equal(requests[0].url, GITHUB_RELEASES_LATEST_URL);
  assert.equal(requests[0].init.headers.Accept, 'application/vnd.github+json');
  assert.equal(requests[0].init.headers['If-None-Match'], undefined);
  assert.equal(requests[0].init.credentials, 'omit');

  // After TTL expires, server responds 304 -> sends If-None-Match, reuses cache, refreshes checkedAt
  mode = '304';
  const t1 = t0 + UPDATE_TTL_MS + 100;
  const revalidated = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'android',
    hostname: 'appassets.androidplatform.net',
    online: true,
    fetchImpl,
    storage,
    now: t1
  });
  assert.equal(requests[1].init.headers['If-None-Match'], 'W/"rel-130"');
  assert.equal(revalidated.status, 'available');
  assert.equal(revalidated.latestVersion, '1.3.0');
  assert.equal(revalidated.actionLabel, 'DOWNLOAD APK');
  assert.equal(
    revalidated.actionUrl,
    'https://github.com/cjrutherford/something-in-the-static/releases/download/v1.3.0/SomethingInTheStatic-1.3.0.apk'
  );
  assert.equal(readUpdateCache(storage).checkedAt, t1);

  // Dismissed release stays dismissed on non-forced 304, clears on forced 304
  dismissUpdate('1.3.0', storage);
  const t2 = t1 + UPDATE_TTL_MS + 100;
  const dismissed304 = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'android',
    hostname: 'appassets.androidplatform.net',
    online: true,
    fetchImpl,
    storage,
    now: t2
  });
  assert.equal(dismissed304.status, 'dismissed');
  assert.equal(readUpdateCache(storage).checkedAt, t2);

  const forced304 = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'android',
    hostname: 'appassets.androidplatform.net',
    online: true,
    force: true,
    fetchImpl,
    storage,
    now: t2 + 50
  });
  assert.equal(forced304.status, 'available');
  assert.equal(readUpdateCache(storage).dismissedVersion, null);

  // Desktop target gets VIEW RELEASE + html_url and reports up-to-date when already on latest
  mode = '200';
  const desktopStorage = createMemoryStorage();
  const desktopRes = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'desktop',
    hostname: '',
    online: true,
    fetchImpl,
    storage: desktopStorage,
    now: t1
  });
  assert.equal(desktopRes.status, 'available');
  assert.equal(desktopRes.actionLabel, 'VIEW RELEASE');
  assert.equal(
    desktopRes.actionUrl,
    'https://github.com/cjrutherford/something-in-the-static/releases/tag/v1.3.0'
  );
  assert.equal(desktopRes.reload, false);

  const desktopUpToDate = await checkForUpdates({
    currentVersion: '1.3.0',
    target: 'desktop',
    hostname: '',
    online: true,
    force: true,
    fetchImpl,
    storage: desktopStorage,
    now: t1 + 50
  });
  assert.equal(desktopUpToDate.status, 'up-to-date');
  assert.equal(desktopUpToDate.latestVersion, '1.3.0');
  assert.equal(desktopUpToDate.cached, false);
});

test('checkForUpdates handles HTTP errors, network failures, and malformed payloads without throwing', async () => {
  const storage = createMemoryStorage();

  const rateLimited = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'desktop',
    hostname: '',
    online: true,
    fetchImpl: async () => makeResponse({ status: 403, ok: false }),
    storage,
    now: 1000
  });
  assert.equal(rateLimited.status, 'error');
  assert.equal(rateLimited.currentVersion, '1.2.1');
  assert.ok(rateLimited.error);

  const networkFail = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'web',
    hostname: 'play.example.com',
    online: true,
    fetchImpl: async () => { throw new Error('network down'); },
    storage,
    now: 2000
  });
  assert.equal(networkFail.status, 'error');
  assert.match(networkFail.error, /network down/);

  const badJson = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'web',
    hostname: 'play.example.com',
    online: true,
    fetchImpl: async () => makeResponse({ jsonData: { version: 'not-a-semver' } }),
    storage,
    now: 3000
  });
  assert.equal(badJson.status, 'error');

  const jsonReject = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'desktop',
    hostname: '',
    online: true,
    fetchImpl: async () => makeResponse({ jsonData: new SyntaxError('unexpected EOF') }),
    storage,
    now: 3500
  });
  assert.equal(jsonReject.status, 'error');
  assert.match(jsonReject.error, /unexpected EOF/);

  const badTag = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'android',
    hostname: '',
    online: true,
    fetchImpl: async () => makeResponse({ jsonData: { tag_name: 'nightly' } }),
    storage,
    now: 3600
  });
  assert.equal(badTag.status, 'error');

  const noFetch = await checkForUpdates({
    currentVersion: '1.2.1',
    target: 'web',
    hostname: 'play.example.com',
    online: true,
    fetchImpl: null,
    storage,
    now: 4000
  });
  assert.equal(noFetch.status, 'error');
});

test('watchServiceWorkerUpdate ignores first-time registration and fires at most once when replacing a controller', () => {
  // Missing navigator/serviceWorker -> safe no-op
  const noop = watchServiceWorkerUpdate(() => { throw new Error('should not run'); }, null);
  assert.equal(typeof noop, 'function');
  noop();

  // First-time install (hadController === false): controllerchange must NOT trigger onReady
  const firstInstallSW = new EventTarget();
  firstInstallSW.controller = null;
  let firstInstallCalls = 0;
  const unsub1 = watchServiceWorkerUpdate(() => { firstInstallCalls += 1; }, { serviceWorker: firstInstallSW });
  firstInstallSW.controller = { scriptURL: '/sw.js' };
  firstInstallSW.dispatchEvent(new Event('controllerchange'));
  assert.equal(firstInstallCalls, 0);
  unsub1();

  // Existing controller (hadController === true): controllerchange triggers onReady at most once
  const existingSW = new EventTarget();
  existingSW.controller = { scriptURL: '/sw.js' };
  let updateCalls = 0;
  const unsub2 = watchServiceWorkerUpdate(() => { updateCalls += 1; }, { serviceWorker: existingSW });
  existingSW.dispatchEvent(new Event('controllerchange'));
  existingSW.dispatchEvent(new Event('controllerchange'));
  assert.equal(updateCalls, 1);
  unsub2();

  // Unsubscribing before controllerchange prevents callback
  const cancelSW = new EventTarget();
  cancelSW.controller = { scriptURL: '/sw.js' };
  let cancelCalls = 0;
  const unsub3 = watchServiceWorkerUpdate(() => { cancelCalls += 1; }, { serviceWorker: cancelSW });
  unsub3();
  cancelSW.dispatchEvent(new Event('controllerchange'));
  assert.equal(cancelCalls, 0);
});
