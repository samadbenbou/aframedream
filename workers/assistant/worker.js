/**
 * The way from the dashboard's server to the free AI models of Cloudflare (Workers AI).
 *
 * Only the website may use it: every request is signed with a private key that never leaves the website's
 * database, and checked here with the public key that the website publishes. No password is shared.
 * Nothing is stored. Deployed by hand: see README.md in this folder.
 */
const TEXT_MODEL = '@cf/google/gemma-4-26b-a4b-it';
const SPEECH_MODEL = '@cf/openai/whisper-large-v3-turbo';
const MAX_BODY = 6_000_000;
const MAX_AGE = 120; // seconds a signature stays valid
const KEY_AGE = 600_000;

let known = { value: null, at: 0 };

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const bytes = (base64) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function siteKey(env, fresh) {
  const age = Date.now() - known.at;
  // A wrong signature may mean that the website has a new key, but must not make us ask for it every time.
  if (known.value && (fresh ? age < 30_000 : age < KEY_AGE)) return known.value;
  const response = await fetch(env.KEY_URL, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`The website did not give its key (${response.status}).`);
  known = { value: (await response.json()).data.public_key, at: Date.now() };
  return known.value;
}

async function signed(request, path, body, env) {
  const time = request.headers.get('X-Time') ?? '';
  const signature = request.headers.get('X-Signature') ?? '';
  if (!/^\d{10}$/.test(time) || Math.abs(Date.now() / 1000 - Number(time)) > MAX_AGE || !/^[A-Za-z0-9+/]{86}==$/.test(signature)) return false;
  const message = new TextEncoder().encode(`${time}.${path}.${hex(await crypto.subtle.digest('SHA-256', body))}`);
  for (const fresh of [false, true]) {
    const key = await crypto.subtle.importKey('raw', bytes(await siteKey(env, fresh)), { name: 'Ed25519' }, false, ['verify']);
    if (await crypto.subtle.verify('Ed25519', key, bytes(signature), message)) return true;
  }
  return false;
}

async function write(input, env) {
  const result = await env.AI.run(TEXT_MODEL, {
    messages: input.messages, temperature: 0.2, max_completion_tokens: 2000,
    response_format: { type: 'json_object' }, chat_template_kwargs: { enable_thinking: false },
  });
  return { text: result.choices?.[0]?.message?.content ?? result.response ?? '' };
}

async function listen(input, env) {
  const result = await env.AI.run(SPEECH_MODEL, { audio: input.audio, vad_filter: true });
  return { text: (result.text ?? '').trim() };
}

const ACTIONS = { '/write': write, '/listen': listen };

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (request.method === 'GET' && pathname === '/') return json({ ok: true });
    const action = ACTIONS[pathname];
    if (request.method !== 'POST' || !action) return json({ error: 'not_found' }, 404);
    if (Number(request.headers.get('Content-Length') ?? 0) > MAX_BODY) return json({ error: 'too_large' }, 413);
    const body = await request.arrayBuffer();
    if (body.byteLength > MAX_BODY) return json({ error: 'too_large' }, 413);
    try {
      if (!(await signed(request, pathname, body, env))) return json({ error: 'signature' }, 401);
    } catch (e) {
      console.error('key', e.message);
      return json({ error: 'key' }, 502);
    }
    try {
      return json(await action(JSON.parse(new TextDecoder().decode(body)), env));
    } catch (e) {
      console.error('model', e.message);
      // 3036 is Cloudflare's code for "today's free allowance is used up".
      return /\b3036\b|daily free allocation/i.test(e.message) ? json({ error: 'allowance' }, 429) : json({ error: 'model' }, 502);
    }
  },
};
