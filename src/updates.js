import { nativePlatform } from './native_bridge.js';

export const UPDATE_CACHE_KEY = 'aetheria_update_check_v1';
export const UPDATE_TTL_MS = 6 * 60 * 60 * 1000;
export const GITHUB_RELEASES_LATEST_URL = 'https://api.github.com/repos/cjrutherford/something-in-the-static/releases/latest';
export const RELEASES_PAGE_URL = 'https://github.com/cjrutherford/something-in-the-static/releases';

const SEMVER_RE = /^[vV]?(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/;
const ANDROID_SIGNED_APK_RE = /^SomethingInTheStatic-.*\.apk$/i;
const ANDROID_EXCLUDED_APK_RE = /unsigned|debug/i;

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function normalizeVersion(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/^[vV]/, '');
  return trimmed || null;
}

function safeUrl(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || !parsed.hostname) return null;
    return trimmed;
  } catch {
    return null;
  }
}

function emptyCache() {
  return {
    checkedAt: 0,
    etag: null,
    latestVersion: null,
    actionLabel: null,
    actionUrl: null,
    dismissedVersion: null
  };
}

function writeUpdateCache(entry, storage = defaultStorage()) {
  const payload = {
    checkedAt: Number.isFinite(entry.checkedAt) ? entry.checkedAt : 0,
    etag: typeof entry.etag === 'string' && entry.etag ? entry.etag : null,
    latestVersion: normalizeVersion(entry.latestVersion),
    actionLabel: typeof entry.actionLabel === 'string' && entry.actionLabel ? entry.actionLabel : null,
    actionUrl: safeUrl(entry.actionUrl),
    dismissedVersion: normalizeVersion(entry.dismissedVersion)
  };
  try {
    storage?.setItem?.(UPDATE_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or sandbox access errors.
  }
  return payload;
}

function buildCheckResult({
  currentVersion,
  latestVersion,
  actionLabel,
  actionUrl,
  dismissedVersion,
  target,
  cached
}) {
  if (latestVersion && compareSemver(latestVersion, currentVersion) > 0) {
    return {
      status: dismissedVersion === latestVersion ? 'dismissed' : 'available',
      currentVersion,
      latestVersion,
      actionLabel,
      actionUrl,
      reload: target === 'web',
      cached
    };
  }
  return {
    status: 'up-to-date',
    currentVersion,
    latestVersion: latestVersion || currentVersion,
    cached
  };
}

export function currentAppVersion() {
  return typeof __APP_VERSION__ === 'string' && __APP_VERSION__ ? __APP_VERSION__ : '0.0.0';
}

export function runtimeTarget({ nativePlatformFn = nativePlatform, win = globalThis.window } = {}) {
  if (nativePlatformFn?.() === 'android') return 'android';
  if (win?.desktopPet) return 'desktop';
  return 'web';
}

export function parseSemver(raw) {
  if (typeof raw !== 'string') return null;
  const match = SEMVER_RE.exec(raw.trim());
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

export function selectReleaseAction(release, target) {
  if (target === 'android') {
    const assets = Array.isArray(release?.assets) ? release.assets : [];
    const apk = assets.find((asset) => (
      typeof asset?.name === 'string'
      && ANDROID_SIGNED_APK_RE.test(asset.name)
      && !ANDROID_EXCLUDED_APK_RE.test(asset.name)
      && Boolean(safeUrl(asset.browser_download_url))
    ));
    return {
      label: 'DOWNLOAD APK',
      url: safeUrl(apk?.browser_download_url) || safeUrl(release?.html_url) || RELEASES_PAGE_URL
    };
  }
  if (target === 'desktop') {
    return {
      label: 'VIEW RELEASE',
      url: safeUrl(release?.html_url) || RELEASES_PAGE_URL
    };
  }
  return {
    label: 'RELOAD',
    url: null,
    reload: true
  };
}

export function isLoopbackHost(hostname) {
  if (typeof hostname !== 'string') return false;
  const host = hostname.trim().toLowerCase();
  if (!host) return false;
  return (
    host === 'localhost'
    || host === '127.0.0.1'
    || host === '[::1]'
    || host === '::1'
    || (host.endsWith('.localhost') && host.length > '.localhost'.length)
  );
}

export function readUpdateCache(storage = defaultStorage()) {
  try {
    const raw = storage?.getItem?.(UPDATE_CACHE_KEY);
    if (!raw) return emptyCache();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return emptyCache();
    return {
      checkedAt: Number.isFinite(parsed.checkedAt) ? parsed.checkedAt : 0,
      etag: typeof parsed.etag === 'string' && parsed.etag ? parsed.etag : null,
      latestVersion: normalizeVersion(parsed.latestVersion),
      actionLabel: typeof parsed.actionLabel === 'string' && parsed.actionLabel ? parsed.actionLabel : null,
      actionUrl: safeUrl(parsed.actionUrl),
      dismissedVersion: normalizeVersion(parsed.dismissedVersion)
    };
  } catch {
    return emptyCache();
  }
}

export function dismissUpdate(version, storage = defaultStorage()) {
  const cache = readUpdateCache(storage);
  return writeUpdateCache(
    { ...cache, dismissedVersion: normalizeVersion(version) },
    storage
  );
}

export async function checkForUpdates({
  currentVersion = currentAppVersion(),
  target = runtimeTarget(),
  fetchImpl = globalThis.fetch,
  storage = defaultStorage(),
  now = Date.now(),
  force = false,
  hostname = globalThis.location?.hostname || '',
  online = globalThis.navigator?.onLine !== false,
  versionUrl = './version.json',
  releaseUrl = GITHUB_RELEASES_LATEST_URL
} = {}) {
  if (!force && isLoopbackHost(hostname)) {
    return { status: 'skipped', reason: 'loopback', currentVersion };
  }
  if (!online) {
    return { status: 'offline', currentVersion };
  }

  const cache = readUpdateCache(storage);
  const cacheAge = now - cache.checkedAt;
  if (!force && cache.checkedAt && cacheAge >= 0 && cacheAge < UPDATE_TTL_MS) {
    return buildCheckResult({
      currentVersion,
      latestVersion: cache.latestVersion,
      actionLabel: cache.actionLabel,
      actionUrl: cache.actionUrl,
      dismissedVersion: cache.dismissedVersion,
      target,
      cached: true
    });
  }

  if (typeof fetchImpl !== 'function') {
    return { status: 'error', currentVersion, error: 'Fetch API unavailable' };
  }

  try {
    if (target === 'web') {
      const res = await fetchImpl(versionUrl, {
        cache: 'no-store',
        credentials: 'same-origin'
      });
      if (!res?.ok) {
        return { status: 'error', currentVersion, error: `HTTP ${res?.status ?? 'error'}` };
      }
      const manifest = await res.json();
      const latestVersion = normalizeVersion(manifest?.version);
      if (!parseSemver(latestVersion)) {
        return { status: 'error', currentVersion, error: 'Invalid version manifest' };
      }
      const action = selectReleaseAction(null, 'web');
      const dismissedVersion = !force && cache.dismissedVersion === latestVersion
        ? cache.dismissedVersion
        : null;
      writeUpdateCache({
        checkedAt: now,
        etag: null,
        latestVersion,
        actionLabel: action.label,
        actionUrl: action.url,
        dismissedVersion
      }, storage);
      return buildCheckResult({
        currentVersion,
        latestVersion,
        actionLabel: action.label,
        actionUrl: action.url,
        dismissedVersion,
        target,
        cached: false
      });
    }

    const headers = { Accept: 'application/vnd.github+json' };
    if (cache.etag) headers['If-None-Match'] = cache.etag;
    const res = await fetchImpl(releaseUrl, { headers, credentials: 'omit' });

    if (res?.status === 304) {
      const dismissedVersion = !force && cache.dismissedVersion === cache.latestVersion
        ? cache.dismissedVersion
        : null;
      const updated = writeUpdateCache({
        ...cache,
        checkedAt: now,
        etag: res.headers?.get?.('etag') || cache.etag,
        dismissedVersion
      }, storage);
      return buildCheckResult({
        currentVersion,
        latestVersion: updated.latestVersion,
        actionLabel: updated.actionLabel,
        actionUrl: updated.actionUrl,
        dismissedVersion: updated.dismissedVersion,
        target,
        cached: true
      });
    }

    if (!res?.ok) {
      return { status: 'error', currentVersion, error: `HTTP ${res?.status ?? 'error'}` };
    }

    const release = await res.json();
    const latestVersion = normalizeVersion(release?.tag_name);
    if (!parseSemver(latestVersion)) {
      return { status: 'error', currentVersion, error: 'Invalid release tag' };
    }
    const action = selectReleaseAction(release, target);
    const dismissedVersion = !force && cache.dismissedVersion === latestVersion
      ? cache.dismissedVersion
      : null;
    writeUpdateCache({
      checkedAt: now,
      etag: res.headers?.get?.('etag') || null,
      latestVersion,
      actionLabel: action.label,
      actionUrl: action.url,
      dismissedVersion
    }, storage);
    return buildCheckResult({
      currentVersion,
      latestVersion,
      actionLabel: action.label,
      actionUrl: action.url,
      dismissedVersion,
      target,
      cached: false
    });
  } catch (error) {
    return {
      status: 'error',
      currentVersion,
      error: error?.message || String(error)
    };
  }
}

export function watchServiceWorkerUpdate(onReady, nav = globalThis.navigator) {
  const sw = nav?.serviceWorker;
  if (!sw || typeof sw.addEventListener !== 'function') return () => {};
  const hadController = Boolean(sw.controller);
  if (!hadController) return () => {};

  let fired = false;
  const handleControllerChange = () => {
    if (fired) return;
    fired = true;
    sw.removeEventListener?.('controllerchange', handleControllerChange);
    if (typeof onReady === 'function') onReady();
  };
  sw.addEventListener('controllerchange', handleControllerChange);
  return () => {
    fired = true;
    sw.removeEventListener?.('controllerchange', handleControllerChange);
  };
}
