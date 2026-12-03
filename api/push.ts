import { getLoungeHost } from '../src/lib/lounge';
import { getLoungeCharacter } from '../src/lib/loungeCharacters';
// The English tutors are characters of their own, registered when this module loads.
import { isLoungeTutor } from '../src/lib/loungeLesson';
import { cleanReachOutLine } from '../src/lib/loungeReachOut';
import { loungeMissedCallInstructions, loungeRingMissedAfterMs, loungeRingSeconds } from '../src/lib/loungeScheduledCall';
import { firebaseAccessToken, readServiceAccount, sendDataToToken, sendPushToToken } from '../src/lib/pushServer';

export const config = { runtime: 'edge' };

// Push notifications for the Android app (2026-11-09).
//   POST ?action=test    (member) -> a test notification to the member's own phones (one in 30 seconds)
//   POST ?action=ring    {ring} (the database, every minute) -> rings the member's phones for a scheduled call, or closes a
//                        ring nobody picked up (a line in the chat and a notification)
//   POST ?action=decline {ring} (the app's 거절 button, which has no sign-in) -> the ring is declined
// ring and decline need no sign-in: a ring's id is random and only the member's phone is told it, and each acts only on a
// ring that is waiting for it.
// Sending to a member for a reason of the service (a character reaching out) is done by the server code that decides it,
// with sendPushToToken from src/lib/pushServer.ts; the members' tokens are in lounge_push_tokens.

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const supabaseBase = () => (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const serviceKey = () => process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const service = (path: string, init: RequestInit = {}) => fetch(`${supabaseBase()}${path}`, {
  ...init, signal: AbortSignal.timeout(10_000),
  headers: { apikey: serviceKey(), Authorization: `Bearer ${serviceKey()}`, 'Content-Type': 'application/json', Prefer: 'return=representation', ...(init.headers as Record<string, string> | undefined) },
});

async function testNotification(req: Request) {
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin && !(process.env.APP_ORIGIN || '').split(',').map(value => value.trim()).includes(origin)) return json({ error: '허용되지 않은 요청입니다.' }, 403);
  const authorization = req.headers.get('authorization') || '';
  if (!/^Bearer \S+$/i.test(authorization)) return json({ error: '로그인이 필요해요.' }, 401);
  const anon = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
  const auth = await fetch(`${supabaseBase()}/auth/v1/user`, { headers: { apikey: anon, Authorization: authorization }, signal: AbortSignal.timeout(10_000) });
  if (!auth.ok) return json({ error: '다시 로그인해 주세요.' }, 401);
  const user = await auth.json() as { id?: string };
  if (!user.id || !/^[0-9a-f-]{36}$/i.test(user.id)) return json({ error: '다시 로그인해 주세요.' }, 401);

  const account = readServiceAccount(process.env);
  if (!account) return json({ error: '알림 서버 설정이 아직 끝나지 않았어요.', code: 'push_not_configured' }, 503);
  const found = await service(`/rest/v1/lounge_push_tokens?user_id=eq.${user.id}&select=token,last_test_at`);
  if (!found.ok) return json({ error: '알림을 준비하고 있어요. 잠시 뒤 다시 시도해 주세요.', code: 'not_ready' }, 503);
  const tokens = await found.json() as Array<{ token: string; last_test_at: string | null }>;
  if (!tokens.length) return json({ error: '이 기기가 아직 알림에 등록되지 않았어요. 알림을 켠 뒤 다시 눌러 주세요.', code: 'no_token' }, 409);
  if (tokens.some(row => row.last_test_at && Date.now() - Date.parse(row.last_test_at) < 30_000)) return json({ error: '잠시 뒤에 다시 눌러 주세요.', code: 'too_soon' }, 429);

  const accessToken = await firebaseAccessToken(account);
  let sent = 0;
  for (const { token } of tokens) {
    const result = await sendPushToToken(account, accessToken, token, { title: '사석에서', body: '알림이 켜졌어요. 캐릭터의 소식을 이곳으로 알려 드릴게요.', url: '/lounge' });
    if (result === 'sent') sent += 1;
    if (result === 'gone') await service(`/rest/v1/lounge_push_tokens?token=eq.${encodeURIComponent(token)}`, { method: 'DELETE' }).catch(() => undefined);
  }
  await service(`/rest/v1/lounge_push_tokens?user_id=eq.${user.id}`, { method: 'PATCH', body: JSON.stringify({ last_test_at: new Date().toISOString() }) }).catch(() => undefined);
  return sent ? json({ ok: true, sent }) : json({ error: '알림을 보내지 못했어요. 알림을 껐다가 다시 켜 주세요.', code: 'send_failed' }, 502);
}

type Ring = { id: string; user_id: string; character_id: string; room_id: string; status: string; sent_at: string | null };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ringId = async (req: Request) => { const body = await req.json().catch(() => ({})) as { ring?: unknown }; return typeof body.ring === 'string' && uuid.test(body.ring) ? body.ring : ''; };

/** Moves a ring on only from the status it is expected in, so two requests at once act on it once. */
async function claimRing(id: string, from: string, change: Record<string, unknown>): Promise<Ring | undefined> {
  const response = await service(`/rest/v1/lounge_call_rings?id=eq.${id}&status=eq.${from}`, { method: 'PATCH', body: JSON.stringify(change) });
  return response.ok ? (await response.json() as Ring[])[0] : undefined;
}

const callTokens = async (userId: string) => {
  const response = await service(`/rest/v1/lounge_push_tokens?user_id=eq.${userId}&calls=eq.true&select=token`);
  return response.ok ? (await response.json() as Array<{ token: string }>).map(row => row.token) : [];
};
const dropToken = (token: string) => service(`/rest/v1/lounge_push_tokens?token=eq.${encodeURIComponent(token)}`, { method: 'DELETE' }).catch(() => undefined);
const characterName = (id: string) => getLoungeCharacter(id)?.name ?? '사석';

/** One line in the character's voice after an unanswered call; empty when the model gives nothing usable. */
async function missedLine(ring: Ring): Promise<string> {
  const character = getLoungeCharacter(ring.character_id);
  const host = getLoungeHost(ring.character_id);
  if (!character || host.id !== ring.character_id || !process.env.OPENAI_API_KEY) return '';
  const found = await service(`/rest/v1/voice_lounge_messages?room_id=eq.${encodeURIComponent(ring.room_id)}&order=id.desc&limit=8&select=kind,text`);
  const recent = found.ok ? (await found.json() as Array<{ kind: string; text: string }>).reverse().map(message => ({ who: message.kind === 'host' ? character.name : '이용자', text: message.text.slice(0, 300) })) : [];
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({
      model: process.env.LOUNGE_REACH_OUT_MODEL || 'gpt-6-luna', reasoning: { effort: 'none' }, max_output_tokens: 200, store: false,
      instructions: loungeMissedCallInstructions,
      input: JSON.stringify({ character: { name: character.name, job: character.role, how_to_talk: String((host as { instruction?: string }).instruction ?? '').slice(0, 500), ...(isLoungeTutor(ring.character_id) ? { teaches: '영어 수업의 튜터. 메시지는 한국어로 쓴다' } : {}) }, recent }),
    }),
  });
  if (!response.ok) return '';
  const body = await response.json() as { output_text?: string; output?: Array<{ content?: Array<{ text?: string }> }> };
  return cleanReachOutLine(body.output_text ?? (body.output ?? []).flatMap(part => part.content ?? []).map(part => part.text ?? '').join(''));
}

async function ringPhones(id: string) {
  const account = readServiceAccount(process.env);
  if (!account) return json({ error: '알림 서버 설정이 아직 끝나지 않았어요.', code: 'push_not_configured' }, 503);
  const found = await service(`/rest/v1/lounge_call_rings?id=eq.${id}&select=*`);
  const ring = found.ok ? (await found.json() as Ring[])[0] : undefined;
  if (!ring) return json({ ok: true, state: 'none' });
  const name = characterName(ring.character_id);

  if (ring.status === 'due') {
    const claimed = await claimRing(id, 'due', { status: 'ringing', sent_at: new Date().toISOString() });
    if (!claimed) return json({ ok: true, state: 'taken' });
    const tokens = await callTokens(ring.user_id);
    const accessToken = tokens.length ? await firebaseAccessToken(account) : '';
    let sent = 0;
    for (const token of tokens) {
      const result = await sendDataToToken(account, accessToken, token, { type: 'incoming_call', ring: id, room: ring.room_id, name }, loungeRingSeconds);
      if (result === 'sent') sent += 1;
      if (result === 'gone') await dropToken(token);
    }
    if (!sent) await claimRing(id, 'ringing', { status: 'failed' });
    console.info('[push] ring', JSON.stringify({ character: ring.character_id, phones: tokens.length, sent }));
    return json({ ok: true, state: sent ? 'ringing' : 'failed' });
  }

  if (ring.status === 'ringing' && ring.sent_at && Date.now() - Date.parse(ring.sent_at) >= loungeRingMissedAfterMs) {
    if (!await claimRing(id, 'ringing', { status: 'missed' })) return json({ ok: true, state: 'taken' });
    const line = await missedLine(ring).catch(() => '');
    // The line is left in the chat first, so the notification always opens something that is there.
    const saved = line ? await service('/rest/v1/voice_lounge_messages', { method: 'POST', body: JSON.stringify({ room_id: ring.room_id, nickname: name, kind: 'host', text: line }) }) : undefined;
    const tokens = await callTokens(ring.user_id);
    const accessToken = tokens.length ? await firebaseAccessToken(account) : '';
    for (const token of tokens) {
      const result = await sendPushToToken(account, accessToken, token, { title: `부재중 전화 · ${name}`, body: saved?.ok ? line : '전화를 받지 못했어요.', url: `/lounge/${ring.room_id}` });
      if (result === 'gone') await dropToken(token);
    }
    return json({ ok: true, state: 'missed' });
  }
  return json({ ok: true, state: ring.status });
}

export default async function handler(req: Request): Promise<Response> {
  const action = new URL(req.url).searchParams.get('action');
  if (!supabaseBase() || !serviceKey()) return json({ error: '서버 설정이 아직 끝나지 않았어요.' }, 503);
  if (req.method !== 'POST') return json({ error: 'POST 요청만 허용됩니다.' }, 405);
  try {
    if (action === 'test') return await testNotification(req);
    if (action === 'ring' || action === 'decline') {
      const id = await ringId(req);
      if (!id) return json({ error: '올바르지 않은 요청이에요.' }, 400);
      if (action === 'ring') return await ringPhones(id);
      await claimRing(id, 'ringing', { status: 'declined' });
      return json({ ok: true });
    }
    return json({ error: '알 수 없는 요청이에요.' }, 404);
  } catch (error) {
    console.error('[push] failed', action, error instanceof Error ? error.message : error);
    return json({ error: '처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.' }, 502);
  }
}
