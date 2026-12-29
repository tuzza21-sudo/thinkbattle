import assert from 'node:assert/strict';
import ts from 'typescript';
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
  const clips = [...Object.keys(calls.loungeCallGreetings).map(id => [id, false]), ...Object.keys(calls.loungeCallCasualGreetings).map(id => [id, true])];
  for (const [id, casual] of clips) {
    const clip = readFileSync(new URL(`../public${calls.loungeCallGreetingUrl(id, casual)}`, import.meta.url));
    assert.ok(clip.length > 1000 && ((clip[0] === 0xff && (clip[1] & 0xe0) === 0xe0) || clip.subarray(0, 3).toString() === 'ID3'), `${id}${casual ? ' casual' : ''}`);
  }
  // A 반말 opening is only ever the second opening of a character that has one.
  for (const id of Object.keys(calls.loungeCallCasualGreetings)) assert.ok(Object.hasOwn(calls.loungeCallGreetings, id), id);
  assert.deepEqual(calls.loungeCallGreeting('trickster', true), { text: calls.loungeCallGreetings.trickster, casual: false });
  assert.equal(calls.loungeCallGreeting('teachertutor', false), undefined, 'Yujin opens with the live lesson');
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
    assert.deepEqual(await (await lounge(request())).json(), { ready: true, casual: false });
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

test('a prepared greeting speaks 반말 as the two speak: an agreement in the room first, else the relationship stage', async () => {
  const originalFetch = globalThis.fetch;
  const names = ['SUPABASE_ANON_KEY', 'ELEVENLABS_API_KEY', 'LOUNGE_CALL_LIMITS', 'LOUNGE_ELEVEN_PAUSED', 'LOUNGE_VOICE_IDS', 'LOUNGE_CLOSEST_START_USERS'];
  const originalEnv = names.map(name => process.env[name]);
  Object.assign(process.env, { SUPABASE_ANON_KEY: 'anon', ELEVENLABS_API_KEY: 'voice', LOUNGE_CALL_LIMITS: 'off', LOUNGE_ELEVEN_PAUSED: 'off', LOUNGE_VOICE_IDS: '' });
  delete process.env.LOUNGE_CLOSEST_START_USERS;
  const user = row().user_id, attempt = '44444444-4444-4444-8444-444444444444';
  const request = character => new Request('https://saseok.kr/api/lounge', {
    method: 'POST', headers: { Authorization: 'Bearer member', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'call-greeting', roomId: room, ring, attempt, character }),
  });
  const agreement = level => ({ room_id: room, room_memory: [{ id: 'speech', kind: 'agreement', summary: '말투', status: 'active', human_quote: '', character_quote: '', speech_level: level, turn: 3 }] });
  let relationships = [], companion = [], relationshipStatus = 200;
  const saved = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    if (url.pathname === '/auth/v1/user') return Response.json({ id: user, email: 'member@saseok.kr' });
    if (url.pathname === '/rest/v1/voice_lounge_relationships') return Response.json(relationships, { status: relationshipStatus });
    if (url.pathname === '/rest/v1/voice_lounge_companion_state') return Response.json(companion);
    assert.equal(url.pathname, '/rest/v1/rpc/save_lounge_call_greeting');
    saved.push(JSON.parse(init.body).p_text);
    return Response.json(true);
  };
  const greet = async character => (await lounge(request(character))).json();
  try {
    // 임시우 with a member he has just met (the start stage, short of the one his 반말 starts at): 존댓말.
    assert.deepEqual(await greet('jaeseok'), { ready: true, casual: false });
    assert.equal(saved.at(-1), calls.loungeCallGreetings.jaeseok);
    // An account that starts at the closest stage (beta adult accounts) hears his 반말.
    process.env.LOUNGE_CLOSEST_START_USERS = user;
    assert.deepEqual(await greet('jaeseok'), { ready: true, casual: true });
    assert.equal(saved.at(-1), calls.loungeCallCasualGreetings.jaeseok);
    // Agreed in the room to keep 존댓말: that holds over the stage.
    companion = [{ state: agreement('polite') }];
    assert.deepEqual(await greet('jaeseok'), { ready: true, casual: false });
    assert.equal(saved.at(-1), calls.loungeCallGreetings.jaeseok);
    // 차유진 keeps 존댓말 until the two agree on 반말.
    companion = [];
    assert.deepEqual(await greet('teacher'), { ready: true, casual: false });
    companion = [{ state: agreement('casual') }];
    assert.deepEqual(await greet('teacher'), { ready: true, casual: true });
    assert.equal(saved.at(-1), calls.loungeCallCasualGreetings.teacher);
    // An agreement made in another room is not this room's.
    companion = [{ state: { ...agreement('casual'), room_id: 'lounge-99999999-9999-4999-8999-999999999999' } }];
    assert.deepEqual(await greet('teacher'), { ready: true, casual: false });
    // How the two speak cannot be read: the live opening decides it, and nothing is recorded.
    const before = saved.length;
    relationshipStatus = 500;
    assert.deepEqual(await greet('teacher'), { ready: false });
    assert.equal(saved.length, before);
    // 백도하 speaks 반말 from the start and has one opening; nothing is read for it.
    assert.deepEqual(await greet('trickster'), { ready: true, casual: false });
    assert.equal(saved.at(-1), calls.loungeCallGreetings.trickster);
  } finally {
    globalThis.fetch = originalFetch;
    for (const [index, name] of names.entries()) {
      if (originalEnv[index] === undefined) delete process.env[name]; else process.env[name] = originalEnv[index];
    }
  }
});

// The page's own hang-up, run with fake calls: the chat must not open (and read the voice still on) before the call is ended.
function leaveIncomingFixture({ ticked = true, answered = Promise.resolve({ room: {} }), slow = false } = {}) {
  const source = ts.createSourceFile('LoungePage.tsx', readFileSync(new URL('../src/components/LoungePage.tsx', import.meta.url), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let initializer;
  const visit = node => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === 'leaveIncomingCall') initializer = node.initializer;
    ts.forEachChild(node, visit);
  };
  visit(source);
  assert.ok(initializer, 'the page still declares leaveIncomingCall');
  const steps = [], timers = [];
  const scope = {
    roomId: room, incomingRing: ring, answerAttempt: 'attempt',
    endingIncoming: { current: false }, callTicked: { current: ticked }, incomingAnswer: { current: answered }, mounted: { current: true },
    incomingCallEnded: () => steps.push('ring screen closed'),
    audio: { disconnect: () => steps.push('audio off') },
    tickLoungeCall: async () => { steps.push('tick'); },
    disconnectLoungeCall: (...args) => slow ? new Promise(() => {}) : (steps.push(['call ended', ...args]), Promise.resolve()),
    navigate: to => steps.push(['chat', to]),
    window: { setTimeout: (callback, ms) => { timers.push([callback, ms]); return timers.length; } },
  };
  const code = ts.transpileModule(`const callback = ${initializer.getText(source)};`, { compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.CommonJS } }).outputText;
  return { leave: new Function(...Object.keys(scope), `${code}\nreturn callback;`)(...Object.values(scope)), steps, timers };
}
const settle = () => new Promise(resolve => setImmediate(resolve));

test('an accepted English lesson keeps the call display and starts the same hold as the call screen', () => {
  const page = readFileSync(new URL('../src/components/LoungePage.tsx', import.meta.url), 'utf8');
  const call = readFileSync(new URL('../src/components/LoungeCall.tsx', import.meta.url), 'utf8');
  const accept = page.slice(page.indexOf('const accept = () => {'), page.indexOf('const acceptTimer'));
  const accepted = accept.slice(accept.indexOf('void answering.then'), accept.indexOf('.catch(err => { if (!cancelled)'));
  assert.match(accepted, /setIncomingAccepted\(true\)/);
  assert.doesNotMatch(accepted, /incomingCallEnded/);
  assert.match(accept, /\.catch\(err => \{ if \(!cancelled\) \{ setIncomingFailure\(errorText\(err\)\); incomingCallEnded\(\); \} \}\)/);
  assert.match(page, /const lessonCallHold = Boolean\(props\.lessonTutor\) && !props\.chat && !props\.preview && !ended;/);
  assert.match(page, /useScreenWakeLock\(lessonCallHold\);/);
  assert.match(page, /if \(!lessonCallHold\) return;\s*void startCallKeepAlive\(\);\s*return \(\) => \{ void stopCallKeepAlive\(\); incomingCallEnded\(\); \};/);
  assert.match(page, /!props\.lessonTutor\) \{/);
  assert.doesNotMatch(page, /<LoungeCall name="예약 전화"/);
  assert.match(page, /if \(scheduledLesson && callPlaced\.current\) \{ void hostTurn\('opening', undefined, true\); return; \}\s*if \(!micPrepared\) return;/);
  assert.match(call, /void startCallKeepAlive\(\);/);
  assert.match(call, /useScreenWakeLock\(!props\.preview\);/);
  assert.match(call, /return \(\) => \{ void stopCallKeepAlive\(\); incomingCallEnded\(\); \};/);
});

test('hanging up a picked-up call counts the time and ends the call before the chat opens', async () => {
  const { leave, steps } = leaveIncomingFixture();
  leave(); leave();
  await settle();
  assert.deepEqual(steps, ['ring screen closed', 'audio off', 'tick', ['call ended', ring, room, 'attempt'], ['chat', `/lounge/${room}`]]);
  // Hung up while the call was still being accepted: it is ended once accepted; a refused one has nothing to end.
  let accept;
  const pending = leaveIncomingFixture({ ticked: false, answered: new Promise(resolve => { accept = resolve; }) });
  pending.leave();
  await settle();
  assert.deepEqual(pending.steps, ['ring screen closed', 'audio off']);
  accept({ room: {} });
  await settle();
  assert.deepEqual(pending.steps.slice(2), [['call ended', ring, room, 'attempt'], ['chat', `/lounge/${room}`]]);
  const refused = leaveIncomingFixture({ ticked: false, answered: Promise.resolve(null) });
  refused.leave();
  await settle();
  assert.deepEqual(refused.steps, ['ring screen closed', 'audio off', ['chat', `/lounge/${room}`]]);
  // A network that never answers holds the member 4 seconds at most.
  const slow = leaveIncomingFixture({ slow: true });
  slow.leave();
  await settle();
  assert.equal(slow.steps.some(step => step[0] === 'chat'), false);
  assert.equal(slow.timers[0][1], 4000);
  slow.timers[0][0]();
  await settle();
  assert.deepEqual(slow.steps.at(-1), ['chat', `/lounge/${room}`]);
});
