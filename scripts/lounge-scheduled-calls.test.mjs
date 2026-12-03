import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadTs } from './lounge-ts-loader.mjs';

const calls = loadTs(fileURLToPath(new URL('../src/lib/loungeScheduledCall.ts', import.meta.url)));
const push = loadTs(fileURLToPath(new URL('../api/push.ts', import.meta.url))).default;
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
