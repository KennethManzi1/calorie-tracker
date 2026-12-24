/* Stands in for the Claude host when the tracker runs as its own app.
   The page asks for claude.use('mcp' | 'sample' | 'assets'). Everything stays on this device. */
(() => {
'use strict';
const HOST = 'https://mcpus.coros.com', AUTH = 'ct-coros-auth', PENDING = 'ct-coros-pending', KEY = 'ct-claude-key', PHOTOS = 'ct-photos';
const HERE = location.origin + location.pathname.replace(/index\.html$/, '');
const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const set = (k, v) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v));
const fail = (code, message) => Object.assign(new Error(message || code), { code, retryable: code === 'server_unavailable' });
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const random = () => b64url(crypto.getRandomValues(new Uint8Array(32)));

/* ---------- COROS sign-in: OAuth with PKCE, no server and no client secret ---------- */
async function send(url, init) {
  let r;
  try { r = await fetch(url, init); } catch (e) { throw fail('server_unavailable'); }
  if (r.status === 429) throw fail('rate_limited');
  if (r.status >= 500) throw fail('server_unavailable');
  return r;
}
async function signIn() {
  let a = get(AUTH) || {};
  if (!a.client || a.redirect !== HERE) {
    const r = await send(HOST + '/connect/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
      client_name: 'Calorie tracker', redirect_uris: [HERE], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'],
      token_endpoint_auth_method: 'none', scope: 'openid mcp.tools offline_access' }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.client_id) throw fail('server_unavailable');
    a = { client: j.client_id, redirect: HERE }; set(AUTH, a);
  }
  const verifier = random(), state = random();
  set(PENDING, { verifier, state });
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  location.href = HOST + '/oauth2/authorize?' + new URLSearchParams({ response_type: 'code', client_id: a.client, redirect_uri: HERE,
    scope: 'openid mcp.tools offline_access', state, code_challenge: challenge, code_challenge_method: 'S256', resource: HOST });
}
async function token(params) {
  const a = get(AUTH);
  const r = await send(HOST + '/oauth2/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: a.client, resource: HOST, ...params }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw fail('needs_reauth', j.error);
  set(AUTH, { ...a, access: j.access_token, refresh: j.refresh_token || a.refresh, until: Date.now() + ((j.expires_in || 3600) - 60) * 1000 });
}
// Back from COROS with ?code=...&state=...
async function finishSignIn() {
  const q = new URLSearchParams(location.search);
  if (!q.has('code') && !q.has('error')) return '';
  history.replaceState(null, '', HERE);
  const p = get(PENDING); set(PENDING, null);
  if (q.has('error')) return `COROS sign-in stopped (${q.get('error')}).`;
  if (!p || p.state !== q.get('state')) return 'COROS sign-in opened outside the app. Open the app from its icon and connect again.';
  try { await token({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: HERE, code_verifier: p.verifier }); return 'COROS connected'; }
  catch (e) { return `COROS sign-in didn't finish (${[e.code, e.message !== e.code && e.message].filter(Boolean).join(': ')}). Try again.`; }
}
let refreshing = null;
async function access(force) {
  const a = get(AUTH);
  if (!a || !a.access) throw fail('server_not_connected');
  if (!force && Date.now() < a.until) return a.access;
  if (!a.refresh) throw fail('needs_reauth');
  // One refresh at a time: each one replaces the refresh token.
  await (refreshing = refreshing || token({ grant_type: 'refresh_token', refresh_token: a.refresh }).finally(() => { refreshing = null; }));
  return get(AUTH).access;
}

/* ---------- COROS data: MCP over HTTP ---------- */
let session = null, seq = 0;
async function rpc(method, params, { note = false, retried = false } = {}) {
  const sid = session && session.sid, headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: 'Bearer ' + await access() };
  if (session) headers['mcp-protocol-version'] = session.version;
  if (sid) headers['mcp-session-id'] = sid;
  const id = ++seq, r = await send(HOST + '/mcp', { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', method, params, ...(note ? {} : { id }) }) });
  if (r.status === 401) {
    if (retried) throw fail('needs_reauth');
    await access(true); return rpc(method, params, { note, retried: true });
  }
  if (!r.ok) throw fail('http_' + r.status, `${method} ${(await r.text().catch(() => '')).slice(0, 100)}`.trim());
  if (note) return {};
  const text = await r.text(), found = r.headers.get('mcp-session-id');
  const messages = /event-stream/.test(r.headers.get('content-type') || '')
    ? text.split(/\r?\n\r?\n/).map(ev => ev.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => l.slice(5).trim()).join('\n')).filter(Boolean).map(d => { try { return JSON.parse(d); } catch (e) { return {}; } })
    : [JSON.parse(text)];
  const m = messages.find(x => x.id === id);
  if (!m) throw fail('bad_reply');
  if (m.error) throw fail('tool_error', m.error.message);
  return { result: m.result, sid: found };
}
let opening = null;
function open() {
  return opening = opening || (async () => {
    session = null;
    const r = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'calorie-tracker', version: '1.0.0' } });
    session = { sid: r.sid, version: r.result.protocolVersion || '2025-06-18' };
    await rpc('notifications/initialized', undefined, { note: true }).catch(() => {});
  })().catch(e => { opening = null; throw e; });
}
async function callTool(server, name, args) {
  await open();
  const call = () => rpc('tools/call', { name, arguments: args || {} });
  let r;
  try { r = await call(); }
  catch (e) { if (e.code !== 'http_404') throw e; opening = null; await open(); r = await call(); } // the session ran out
  if (r.result.isError) throw fail('tool_error');
  return r.result;
}

/* ---------- Photo estimates: the person's own Claude API key, sent only to Anthropic ---------- */
const nullable = type => ({ anyOf: [{ type }, { type: 'null' }] });
const FOOD = { type: 'object', additionalProperties: false, required: ['food', 'name', 'kcal', 'protein', 'carbs', 'fat', 'low', 'high', 'items', 'unsure'], properties: {
  food: { type: 'boolean' }, name: nullable('string'), kcal: nullable('number'), protein: nullable('number'), carbs: nullable('number'), fat: nullable('number'), low: nullable('number'), high: nullable('number'),
  items: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['name', 'portion', 'kcal'], properties: { name: { type: 'string' }, portion: { type: 'string' }, kcal: { type: 'number' } } } },
  unsure: nullable('string') } };
const readBase64 = blob => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1]); f.onerror = no; f.readAsDataURL(blob); });
async function estimate(prompt, { images, signal }) {
  const { default: Anthropic } = await import('./vendor/anthropic.js');
  const client = new Anthropic({ apiKey: get(KEY), dangerouslyAllowBrowser: true, timeout: 120000, maxRetries: 1 });
  let m;
  try {
    m = await client.beta.messages.create({
      model: 'claude-opus-5-6', max_tokens: 16000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: FOOD } },
      messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: await readBase64(images) } }, { type: 'text', text: prompt }] }]
    }, { signal });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw fail('bad_key');
    if (e instanceof Anthropic.RateLimitError) throw fail('rate_limited');
    if (e instanceof Anthropic.BadRequestError) throw fail(/credit|billing/i.test(e.message) ? 'no_credit' : /image/i.test(e.message) ? 'image_rejected' : 'failed');
    throw fail('failed');
  }
  if (m.stop_reason !== 'end_turn') throw fail('failed');
  return JSON.parse(m.content.filter(b => b.type === 'text').map(b => b.text).join(''));
}

/* ---------- Food photos, kept in this app's own cache and served by sw.js ---------- */
const photoUrl = id => HERE + '_blob/' + id;
const savePhoto = async (id, blob) => { await (await caches.open(PHOTOS)).put(photoUrl(id), new Response(blob, { headers: { 'content-type': 'image/jpeg' } })); return { id }; };

const parts = {
  mcp: async () => (get(AUTH) || {}).access ? { callTool } : null,
  sample: async () => get(KEY) ? { limits: async () => ({ images: true }), json: estimate } : null,
  assets: async () => 'caches' in window ? { upload: blob => savePhoto(random().slice(0, 22), blob) } : null
};
window.claude = { use: async name => parts[name] ? parts[name]() : null };

/* ---------- Used by the Setup tab ---------- */
window.phoneApp = {
  finishSignIn, signIn,
  connected: () => !!(get(AUTH) || {}).access,
  signOut() { session = opening = null; const a = get(AUTH); set(AUTH, a && a.client ? { client: a.client, redirect: a.redirect } : null); },
  hasKey: () => !!get(KEY), setKey: k => set(KEY, k || null),
  removePhoto: async id => { try { await (await caches.open(PHOTOS)).delete(photoUrl(id)); } catch (e) {} },
  async backup(log) {
    const photos = {}, box = await caches.open(PHOTOS);
    for (const e of Object.values(log.entries)) if (e.photo) { const r = await box.match(photoUrl(e.photo)); if (r) photos[e.photo] = await readBase64(await r.blob()); }
    return JSON.stringify({ app: 'calorie-tracker', version: 1, log, photos });
  },
  async restore(text) {
    const j = JSON.parse(text);
    if (j.app !== 'calorie-tracker' || !j.log || typeof j.log.entries !== 'object') throw new Error('not a backup');
    for (const [id, b] of Object.entries(j.photos || {})) if (/^[\w-]{8,64}$/.test(id)) await savePhoto(id, new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'image/jpeg' }));
    return j.log;
  }
};
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
