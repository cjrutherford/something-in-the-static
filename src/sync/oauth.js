export const API = 'https://optimistic-tanuki.com/api/oauth';
const client_id = 'something-in-the-static';
const callback = 'com.aetheria.vpet://auth/callback';
const key = 'static.oauth';
const encode = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
const random = () => encode(crypto.getRandomValues(new Uint8Array(32)));

export function session(native, web = window) {
  const redirect_uri = native ? callback : web.location.origin + web.location.pathname;
  let access, expires, refresh, pending, initialized, receive;
  const save = async () => {
    const value = JSON.stringify({ refresh, pending });
    if (native) await native.write({ value });
    else web.sessionStorage.setItem(key, value);
  };
  const form = (path, fields) => fetch(API + path, {
    method: 'POST', body: new URLSearchParams({ client_id, ...fields }),
    credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(15000)
  });
  async function exchange(fields) {
    const response = await form('/token', fields);
    const body = await response.json();
    if (!response.ok || !body.access_token || !body.refresh_token || body.scope !== client_id) {
      if (body.error === 'invalid_grant') {
        access = refresh = undefined;
        await save();
      }
      throw new Error('Sign-in failed');
    }
    refresh = body.refresh_token;
    access = body.access_token;
    expires = Date.now() + (body.expires_in - 30) * 1000;
    await save();
  }
  async function complete(url) {
    const parsed = new URL(url);
    const params = parsed.searchParams;
    if (url.split('?')[0] !== redirect_uri || parsed.hash || !pending || pending.redirect_uri !== redirect_uri ||
      pending.state !== params.get('state') || Date.now() > pending.until) throw new Error('Unexpected callback');
    const verifier = pending.verifier;
    pending = undefined;
    await save();
    if (!params.get('code') || params.has('error')) throw new Error('Cancelled');
    await exchange({ grant_type: 'authorization_code', redirect_uri, code_verifier: verifier, code: params.get('code') });
  }
  return {
    get connected() { return !!refresh; },
    async init(onReturn) {
      receive = onReturn;
      if (initialized) return false;
      const href = web.location.href;
      const params = new URL(href).searchParams;
      const returning = !native && params.has('state') && (params.has('code') || params.has('error'));
      if (returning) web.history.replaceState(null, '', redirect_uri);
      const raw = native ? (await native.read()).value : web.sessionStorage.getItem(key);
      ({ refresh, pending } = JSON.parse(raw || '{}'));
      if (native) await native.addListener('callback', ({ url }) => receive(() => complete(url)));
      initialized = true;
      if (returning) {
        try { await complete(href); }
        catch (error) { throw Object.assign(error, { callback: true }); }
      }
      return returning;
    },
    async login() {
      const verifier = random();
      const code_challenge = encode(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
      pending = { state: random(), verifier, redirect_uri, until: Date.now() + 600000 };
      await save();
      const url = API + '/authorize?' + new URLSearchParams({
        client_id, redirect_uri, state: pending.state, response_type: 'code', code_challenge, code_challenge_method: 'S256'
      });
      if (native) await native.open({ url });
      else web.location.assign(url);
    },
    async logout() {
      const token = refresh;
      refresh = access = pending = undefined;
      await save();
      if (token && !(await form('/revoke', { token })).ok) throw new Error('Revocation failed');
    },
    async request(write) {
      if (!refresh) throw new Error('Disconnected');
      for (let attempt = 0; attempt < 2; attempt++) {
        if (!access || Date.now() >= expires) await exchange({ grant_type: 'refresh_token', refresh_token: refresh });
        const response = await fetch(API + '/sanctuary', {
          credentials: 'omit', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000),
          method: write ? 'PUT' : 'GET', body: write ? JSON.stringify(write) : undefined,
          headers: { Authorization: 'Bearer ' + access, ...(write && { 'Content-Type': 'application/json' }) }
        });
        if (response.status === 401) { access = undefined; continue; }
        if (!response.ok) throw Object.assign(new Error('Sync failed'), { status: response.status });
        return response.json();
      }
      throw new Error('Unauthorized');
    }
  };
}
