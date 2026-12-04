import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadTs } from './lounge-ts-loader.mjs';

const calls = loadTs(fileURLToPath(new URL('../src/lib/loungeScheduledCall.ts', import.meta.url)));
const push = loadTs(fileURLToPath(new URL('../api/push.ts', import.meta.url))).default;
const lounge = loadTs(fileURLToPath(new URL('../api/lounge.ts', import.meta.url))).default;
const ring = '11111111-1111-4111-8111-111111111111';
const room = 'lounge-22222222-2222-4222-8222-222222222222';
const post = (action, body) => push(new Request(`https://saseok.kr/api/push?action=${action}`, { method: 'POST', body: JSON.stringify(body) }));

const keys = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const pem = `-----BEGIN PRIVATE KEY-----\n${Buffer.from(await crypto.subtle.exportKey('pkcs8', keys.privateKey)).toString('base64')}\n-----END PRIVATE KEY-----`;
Object.assign(process.env, { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'service', OPENAI_API_KEY: 'key', FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ project_id: 'p', client_email: 'a@b.c', private_key: pem }) });

/** A fake database with one ring, one phone, and everything that was sent. */
function world(state) {
  const seen = { fcm: [], messages: [], patches: [] };
  const reply = body => new Response(JSON.stringify(body), { status: 200 });
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(String(input));
    if (url.host === 'oauth2.googleapis.com') return reply({ access_token: 'token', expires_in: 3600 });
    if (url.host === 'fcm.googleapis.com') { seen.fcm.push(JSON.parse(init.body).message); return reply({}); }
    if (url.host === 'api.openai.com') return reply({ output_text: '전화했었어. 편할 때 말 걸어 줘.' });
    if (url.pathname === '/rest/v1/lounge_call_rings') {
      if (init.method !== 'PATCH') return reply(state.ring ? [state.ring] : []);
      if (url.searchParams.get('status') !== `eq.${state.ring?.status}`) return reply([]);
      Object.assign(state.ring, JSON.parse(init.body)); seen.patches.push(state.ring.status); return reply([state.ring]);
    }
    if (url.pathname === '/rest/v1/lounge_push_tokens') return reply([{ token: 'phone-token' }]);
    if (url.pathname === '/rest/v1/voice_lounge_messages') {
      if (init.method === 'POST') { seen.messages.push(JSON.parse(init.body)); return reply([{}]); }
      return reply([{ kind: 'human', text: '내일 아침에 전화해 줘' }]);
    }
    throw new Error(`unexpected ${url}`);
  };
  return seen;
}
const row = extra => ({ id: ring, user_id: '33333333-3333-4333-8333-333333333333', character_id: 'interpretertutor', room_id: room, status: 'due', sent_at: null, ...extra });

test('a due ring is sent once as a data message the app rings for', async () => {
  const seen = world({ ring: row() });
  assert.equal((await (await post('ring', { ring })).json()).state, 'ringing');
  assert.equal(seen.fcm.length, 1);
  assert.equal(seen.fcm[0].notification, undefined);
  assert.deepEqual({ ...seen.fcm[0].data }, { type: 'incoming_call', ring, room, name: '문정우' });
  assert.equal(seen.fcm[0].android.ttl, `${calls.loungeRingSeconds}s`);
  // A second request while it rings does nothing.
  await post('ring', { ring });
  assert.equal(seen.fcm.length, 1);
});

test('a ring nobody picked up leaves one line in the chat and a missed-call notification', async () => {
  const seen = world({ ring: row({ status: 'ringing', sent_at: new Date(Date.now() - 60_000).toISOString() }) });
  assert.equal((await (await post('ring', { ring })).json()).state, 'missed');
  assert.equal(seen.messages.length, 1);
  assert.equal(seen.messages[0].kind, 'host');
  assert.match(seen.fcm[0].notification.title, /^부재중 전화/);
});

test('a declined ring is not missed, and an unknown or malformed ring does nothing', async () => {
  const state = { ring: row({ status: 'ringing', sent_at: new Date().toISOString() }) };
  const seen = world(state);
  assert.equal((await post('decline', { ring })).status, 200);
  assert.equal(state.ring.status, 'declined');
  await post('ring', { ring });
  assert.equal(seen.fcm.length + seen.messages.length, 0);
  assert.equal((await post('ring', { ring: 'x' })).status, 400);
  const none = world({ ring: null });
  assert.equal((await (await post('ring', { ring })).json()).state, 'none');
  assert.equal(none.fcm.length, 0);
});

test('days are told as they are chosen', () => {
  assert.equal(calls.loungeCallDaysText([0, 1, 2, 3, 4, 5, 6]), '매일');
  assert.equal(calls.loungeCallDaysText([1, 2, 3, 4, 5]), '평일');
  assert.equal(calls.loungeCallDaysText([0, 6]), '주말');
  assert.equal(calls.loungeCallDaysText([0, 3, 1]), '월·수·일');
});

test('each scheduled greeting ships with the clip the app preloads', () => {
  for (const id of Object.keys(calls.loungeCallGreetings)) {
    const clip = readFileSync(new URL(`../public${calls.loungeCallGreetingUrl(id)}`, import.meta.url));
    assert.ok(clip.length > 1000 && ((clip[0] === 0xff && (clip[1] & 0xe0) === 0xe0) || clip.subarray(0, 3).toString() === 'ID3'), id);
  }
});

test('a prepared greeting checks the call allowance and records the matching text without calling a model', async () => {
  const originalFetch = globalThis.fetch;
  const names = ['SUPABASE_ANON_KEY', 'ELEVENLABS_API_KEY', 'LOUNGE_CALL_LIMITS', 'LOUNGE_ELEVEN_PAUSED', 'LOUNGE_VOICE_IDS'];
  const originalEnv = names.map(name => process.env[name]);
  Object.assign(process.env, { SUPABASE_ANON_KEY: 'anon', ELEVENLABS_API_KEY: 'voice', LOUNGE_CALL_LIMITS: 'on', LOUNGE_ELEVEN_PAUSED: 'off', LOUNGE_VOICE_IDS: '' });
  const user = row().user_id, character = row().character_id, attempt = '44444444-4444-4444-8444-444444444444';
  const request = () => new Request('https://saseok.kr/api/lounge', {
    method: 'POST', headers: { Authorization: 'Bearer member', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'call-greeting', roomId: room, ring, attempt, character, text: 'ignored client text' }),
  });
  const saved = [];
  let exhausted = false, validRing = true;
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.host, 'db.test');
    if (url.pathname === '/auth/v1/user') return Response.json({ id: user });
    if (url.pathname === '/rest/v1/rpc/lounge_call_status') return Response.json({ seconds: exhausted ? 9000 : 0, tester: true });
    assert.equal(url.pathname, '/rest/v1/rpc/save_lounge_call_greeting');
    assert.equal(init.headers.Authorization, 'Bearer service');
    saved.push(JSON.parse(init.body));
    return Response.json(validRing);
  };
  try {
    assert.deepEqual(await (await lounge(request())).json(), { ready: true });
    assert.deepEqual(saved, [{ p_ring: ring, p_room: room, p_attempt: attempt, p_user: user, p_character: character, p_text: calls.loungeCallGreetings[character] }]);
    validRing = false;
    assert.deepEqual(await (await lounge(request())).json(), { ready: false });
    exhausted = true;
    const refused = await lounge(request());
    assert.equal(refused.status, 403);
    assert.equal((await refused.json()).code, 'lounge_speech_allowance');
    assert.equal(saved.length, 2);
    process.env.LOUNGE_ELEVEN_PAUSED = 'on';
    assert.deepEqual(await (await lounge(request())).json(), { ready: false });
    assert.equal(saved.length, 2);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [index, name] of names.entries()) {
      if (originalEnv[index] === undefined) delete process.env[name]; else process.env[name] = originalEnv[index];
    }
  }
});
