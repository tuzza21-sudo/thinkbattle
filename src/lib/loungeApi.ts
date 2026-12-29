import type { LoungeCallSchedule } from './loungeScheduledCall';
import { supabase } from './supabase';
import { isLoungeWithdrawnHost, loungeNeedsStudy, normalizeLoungeTopicBrief, type LoungeHelpKind, type LoungeSpeechEngine, type LoungeTopicBrief, type LoungeHostId, type LoungeAgeGroup, type LoungeThemeId, type LoungeRoom, type LoungeRoomSummary, type LoungeSpace, type LoungeSpaceTable, type LoungeOpenTable, type LoungeSpaceWait, type LoungeMember, type LoungeMessage, type LoungeTopicStudy } from './lounge';
import type { LoungeHostReason, LoungeSession, LoungeSessionAction } from './loungeSession';
import { loungeDogyeomId, loungeDogyeomTitle } from './loungeDogyeom';
import type { RelationshipView } from './relationship/types';
import type { LoungeCharacterPost } from './loungePhotos';
import type { LoungeCustomCharacterRow, LoungeCustomPortraitUsage, LoungeCustomSheet } from './loungeCustomCharacters';
import type { LoungeScenarioRow } from './loungeScenarios';
import type { LoungeMemberPersonaRow } from './loungePersonas';

export class LoungeApiError extends Error {
  code: string | undefined;
  retryable: boolean;
  retryAfterSeconds: number;
  constructor(message: string, code?: string, retryable = true, retryAfterSeconds = 60) {
    super(message); this.code = code; this.retryable = retryable; this.retryAfterSeconds = retryAfterSeconds;
  }
}

/** Bounds the chat request before its stream is handed off, including a stalled auth/session refresh. */
export const loungeHostRequestTiming = { responseMs: 30_000 };
async function withLoungeHostDeadline<T>(task: (signal: AbortSignal) => Promise<T>, outer?: AbortSignal): Promise<T> {
  const deadline = new AbortController();
  const signal = outer ? AbortSignal.any([outer, deadline.signal]) : deadline.signal;
  let onAbort: () => void = () => {};
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => reject(signal.reason ?? new DOMException('Request aborted', 'AbortError'));
    if (signal.aborted) onAbort(); else signal.addEventListener('abort', onAbort, { once: true });
  });
  const timer = setTimeout(() => deadline.abort(new LoungeApiError('답변 서버의 응답이 늦어지고 있어요. 잠시 후 다시 연결할게요.', 'lounge_reply_timeout', true, 5)), loungeHostRequestTiming.responseMs);
  try { return await Promise.race([aborted, Promise.resolve().then(() => { signal.throwIfAborted(); return task(signal); })]); }
  finally { clearTimeout(timer); signal.removeEventListener('abort', onAbort); }
}

export function loungeConnectionError(error: unknown, source = '서버') {
  if (error instanceof LoungeApiError) return error;
  const message = error instanceof Error ? error.message : typeof error === 'object' && error !== null && 'message' in error ? String(error.message) : '';
  return /failed to fetch|fetch failed|networkerror|network request failed|load failed/i.test(message)
    ? new LoungeApiError(`${source} 연결이 끊겼어요. 인터넷 연결을 확인한 뒤 잠시 후 다시 시도해 주세요.`, 'lounge_network_error', true, 10)
    : error;
}

async function loungeFetch(url: string, init: RequestInit, source = '서버') {
  try { return await fetch(url, init); }
  catch (error) { if (init.signal?.aborted) throw error; throw loungeConnectionError(error, source); }
}

const sessionExpired = () => new LoungeApiError('로그인 세션이 끝났어요. 다시 로그인해 주세요.', 'lounge_session_expired', false);
async function loungeAccessToken(forceRefresh = false) {
  try {
    let { data, error } = forceRefresh ? await supabase.auth.refreshSession() : await supabase.auth.getSession();
    if (error) throw error;
    // A missing session is retried once through a refresh before the member is told to log in again.
    if (!data.session && !forceRefresh) ({ data, error } = await supabase.auth.refreshSession());
    if (!data.session?.access_token) throw sessionExpired();
    return data.session.access_token;
  } catch (error) { if (error instanceof LoungeApiError) throw error; throw loungeConnectionError(error, '로그인 서버'); }
}
/** Sends an authenticated request; if the server rejects the token, refreshes the session once and sends it again. */
export async function loungeAuthorizedFetch(url: string, init: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> }, source: string) {
  const send = async (forceRefresh: boolean) => {
    init.signal?.throwIfAborted();
    const token = await loungeAccessToken(forceRefresh);
    init.signal?.throwIfAborted();
    return loungeFetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } }, source);
  };
  const response = await send(false);
  if (response.status !== 401) return response;
  const retried = await send(true);
  if (retried.status === 401) throw sessionExpired();
  return retried;
}

export async function requestLoungeVoiceToken(roomId: string) {
  const init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ roomName: roomId }) };
  let response: Response;
  try { response = await loungeAuthorizedFetch('/api/livekit-token', init, '음성 서버'); }
  catch (error) {
    if (!(error instanceof LoungeApiError) || error.code !== 'lounge_network_error') throw error;
    await new Promise(resolve => setTimeout(resolve, 500));
    response = await loungeAuthorizedFetch('/api/livekit-token', init, '음성 서버');
  }
  const credentials = await response.json().catch(() => null);
  if (!response.ok) throw new LoungeApiError(typeof credentials?.error === 'string' ? credentials.error : '음성 서버에 연결하지 못했어요. 연결 재시도를 눌러 주세요.', `lounge_voice_http_${response.status}`, response.status >= 500 || response.status === 429, 10);
  if (typeof credentials?.url !== 'string' || !/^wss?:\/\//.test(credentials.url) || typeof credentials.token !== 'string' || !credentials.token) throw new LoungeApiError('음성 서버의 연결 응답이 불완전해요. 연결 재시도를 눌러 주세요.', 'lounge_voice_invalid_response', true, 10);
  return credentials as {url:string;token:string};
}

export async function loungeRpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  let result;
  try { result = await supabase.rpc(name, args); }
  catch (error) { throw loungeConnectionError(error, '발언·참가 상태 서버'); }
  const { data, error } = result;
  if (error) {
    const connection = loungeConnectionError(error, '발언·참가 상태 서버');
    if (connection instanceof LoungeApiError) throw connection;
    if (/schema cache|does not exist|Could not find/i.test(error.message)) throw new Error('라운지 서버를 준비 중입니다. 먼저 화면 미리보기로 둘러보세요.');
    throw new Error(error.message);
  }
  return data as T;
}
export const createLounge = async (persona: LoungeHostId, topic: string, capacity: number, nickname: string, theme: LoungeThemeId = 'rooftop', topicBrief?: LoungeTopicBrief) => {
  const title = topic.trim();
  if (!title || title.length > 160) throw new Error('대화할 주제를 1~160자로 직접 입력해 주세요.');
  const brief = topicBrief === undefined ? undefined : normalizeLoungeTopicBrief(topicBrief);
  const studyRequired = Boolean(brief) || loungeNeedsStudy(title);
  const id = await loungeRpc<string>('create_voice_lounge', { p_persona: persona, p_topic: title, p_capacity: capacity, p_nickname: nickname, p_theme: theme, p_study_required: studyRequired, ...(brief ? { p_topic_brief: brief } : {}) });
  // Start while the creator enters the room; the room shares this in-flight request.
  if (studyRequired) void prepareLoungeTopic(id).catch(() => {});
  return id;
};
export const startLoungeDogyeom = (nickname: string) => loungeRpc<string>('create_voice_lounge', {
  p_persona: loungeDogyeomId, p_topic: loungeDogyeomTitle, p_capacity: 1, p_nickname: nickname, p_theme: 'hotellobby',
});
// A database still on an earlier draft of the spaces migration answers with fewer columns; fill them so the page renders.
export const listLoungeSpaces = async () => (await loungeRpc<Array<Partial<LoungeSpace> & Pick<LoungeSpace, 'id' | 'name' | 'host_persona' | 'theme'>>>('list_voice_lounge_spaces', {}))
  .map((space): LoungeSpace => ({ capacity: 6, present_count: 0, topic: null, ...space, table_count: space.table_count ?? (space.present_count ? 1 : 0),
    participants: space.participants ?? [], seat_free: space.seat_free ?? true, waiting: space.waiting ?? 0 }));
/** Opens a room in a place with the owner's topic, the character who helps the conversation and, if chosen, how many people sit at it (2 to 6). */
export const openLoungeTable = (spaceId: string, nickname: string, topic: string, persona: LoungeHostId, ages: LoungeAgeGroup[] = [], capacity?: number) =>
  loungeRpc<string>('open_voice_lounge_table', { p_space: spaceId, p_nickname: nickname, p_topic: topic, p_persona: persona, p_ages: ages, ...(capacity ? { p_capacity: capacity } : {}) });
/** The owner changes the character helping the room. */
export const setLoungePersona = (roomId: string, persona: LoungeHostId) => loungeRpc<void>('set_voice_lounge_persona', { p_room: roomId, p_persona: persona });
const fillTable = <T extends Partial<LoungeSpaceTable> & Pick<LoungeSpaceTable, 'id'>>(table: T) =>
  ({ topic: null, present_count: 0, capacity: 6, mine: false, host_persona: 'jaeseok' as LoungeHostId, male_count: 0, female_count: 0, owner: null, age_groups: [] as LoungeAgeGroup[], ...table, participants: table.participants ?? [] });
/** Every open room in the house, fullest first among those with a free seat. */
export const listLoungeOpenTables = async () => (await loungeRpc<Array<Partial<LoungeOpenTable> & Pick<LoungeOpenTable, 'id' | 'space_id' | 'space_name' | 'theme'>>>('list_voice_lounge_open_tables', {}))
  .map((table): LoungeOpenTable => fillTable(table));
/** Keeps the visitor's place in line for a full space; returns a table once a seat is free for them. */
export const waitLoungeSpace = (spaceId: string) => loungeRpc<LoungeSpaceWait>('wait_voice_lounge_space', { p_space: spaceId });
export const leaveLoungeWait = (spaceId: string) => loungeRpc<void>('leave_voice_lounge_wait', { p_space: spaceId });
export const listLoungeSpaceTables = async (spaceId: string) => (await loungeRpc<Array<Partial<LoungeSpaceTable> & Pick<LoungeSpaceTable, 'id'>>>('list_voice_lounge_space_tables', { p_space: spaceId }))
  .map((table): LoungeSpaceTable => fillTable(table));
/** Sits at a chosen table if a seat is free (people waiting in line get free seats first). */
export const enterLoungeTable = (roomId: string, nickname: string) => loungeRpc<string>('enter_voice_lounge_table', { p_room: roomId, p_nickname: nickname });
/** Solo play: a private one-to-one with the space's character; an unfinished one is continued. */
export const startLoungeSolo = (spaceId: string, nickname: string, persona?: LoungeHostId) => loungeRpc<string>('start_voice_lounge_solo', { p_space: spaceId, p_nickname: nickname, ...(persona ? { p_persona: persona } : {}) });
/** Keeps or takes the AI voice for this table; returns who sends it now. */
export const claimLoungeBroadcaster = (roomId: string) => loungeRpc<string | null>('claim_voice_lounge_broadcaster', { p_room: roomId });
export const setLoungeTopic = (roomId: string, topic: string, source: 'ai' | 'member') => loungeRpc<void>('set_voice_lounge_topic', { p_room: roomId, p_topic: topic, p_source: source });
export const listOpenLounges = () => loungeRpc<LoungeRoomSummary[]>('list_open_voice_lounges', {});
export const joinLounge = (id: string, nickname: string) => loungeRpc<void>('join_voice_lounge', { p_room: id, p_nickname: nickname });
export const controlLounge = (id: string, action: 'start' | 'end' | 'leave' | 'heartbeat') => loungeRpc<void>('control_voice_lounge', { p_room: id, p_action: action });
// Beta limits: the member's daily allowance (seconds) for 1:1 talks and shared rooms; the Left values are null when not limited.
export type LoungeBetaUsage = { limited: boolean; soloLimit: number; groupLimit: number; soloLeft: number | null; groupLeft: number | null };
export const getMyLoungeBetaUsage = () => loungeRpc<LoungeBetaUsage>('get_my_lounge_beta_usage', {});
export const postLoungeMessage = (id: string, text: string) => loungeRpc<void>('post_voice_lounge_message', { p_room: id, p_text: text });
export const requestLoungeModerator = (id: string, kind: Exclude<LoungeHelpKind, 'direct'> = 'spark') => loungeRpc<void>('request_voice_lounge_moderator', { p_room: id, p_kind: kind });
export async function controlLoungeSession(id: string, action: LoungeSessionAction, turnId?: string, seconds = 0) {
  const args = { p_room: id, p_action: action, p_turn: turnId ?? null, p_seconds: seconds };
  try { return await loungeRpc<LoungeSession>('control_voice_lounge_session', args); }
  catch (error) {
    // Starting this captured turn is idempotent. Other mutations and paid audio are not replayed.
    if (action !== 'begin' || !turnId || !(error instanceof LoungeApiError) || error.code !== 'lounge_network_error') throw error;
    await new Promise(resolve => setTimeout(resolve, 500));
    return loungeRpc<LoungeSession>('control_voice_lounge_session', args);
  }
}
export async function loadLounge(id: string) {
  const results = await Promise.all([
    supabase.from('voice_lounge_rooms').select('*, space:voice_lounge_spaces(name)').eq('id', id).maybeSingle(),
    supabase.from('voice_lounge_members').select('*').eq('room_id', id).eq('active', true),
    supabase.from('voice_lounge_messages').select('*').eq('room_id', id).order('id', { ascending: false }).limit(60),
  ]);
  for (const result of results) if (result.error) throw loungeConnectionError(new Error(result.error.message), '대화방 상태 서버');
  if (!results[0].data) throw new LoungeApiError('대화방을 찾을 수 없거나 참가 권한이 없어요. 라운지에서 다시 입장해 주세요.', 'lounge_access_denied', false);
  const room = results[0].data as LoungeRoom;
  let session: LoungeSession | null = null;
  if (room.guided_session && room.status !== 'lobby') {
    const result = await supabase.from('voice_lounge_sessions').select('*').eq('room_id', id).maybeSingle();
    if (result.error) throw loungeConnectionError(new Error(result.error.message), '대화방 상태 서버');
    session = result.data as LoungeSession | null;
  }
  return { room, session, members: results[1].data as LoungeMember[], messages: (results[2].data as LoungeMessage[]).reverse() };
}
/** How many earlier messages a one-to-one chat loads at a time (see loadEarlierLoungeMessages). */
export const loungeHistoryPage = 50;
/**
 * The messages before `beforeId` in a member's one-to-one chat, oldest first: the room's own and, since a chat could be
 * spread over several rooms before 20261208, those of their earlier rooms with the same character (migration
 * 20261208000200). Without that migration only this room's earlier messages are read.
 */
export async function loadEarlierLoungeMessages(roomId: string, beforeId?: number, limit = loungeHistoryPage): Promise<LoungeMessage[]> {
  const ranked = await supabase.rpc('get_my_lounge_history', { p_room: roomId, p_before: beforeId ?? null, p_limit: limit });
  if (!ranked.error) return (ranked.data as LoungeMessage[]).slice().reverse();
  const query = supabase.from('voice_lounge_messages').select('*').eq('room_id', roomId);
  const own = await (beforeId === undefined ? query : query.lt('id', beforeId)).order('id', { ascending: false }).limit(limit);
  if (own.error) throw loungeConnectionError(new Error(own.error.message), '대화방 상태 서버');
  return (own.data as LoungeMessage[]).reverse();
}
/**
 * Whether a room has a message newer than `afterId`: one id at most, the cheap check a one-to-one room makes every
 * second instead of reading the room, its members and sixty messages (about 15 KB a second per open room before).
 */
export async function hasNewLoungeMessage(id: string, afterId: number) {
  const result = await supabase.from('voice_lounge_messages').select('id').eq('room_id', id).gt('id', afterId).limit(1);
  if (result.error) throw loungeConnectionError(new Error(result.error.message), '대화방 상태 서버');
  return (result.data?.length ?? 0) > 0;
}
export async function reviewLoungeInteraction(roomId: string, messageId?: number) {
  return interactionRequest({ roomId, action: 'review', ...(messageId ? { messageId } : {}) });
}
export const syncLoungeSafety = (roomId: string) => interactionRequest({ roomId, action: 'sync' });
export const releaseLoungeRestriction = (roomId: string, targetId: string) => interactionRequest({ roomId, action: 'release', targetId });
async function interactionRequest(body: Record<string, unknown>) {
  const response = await loungeAuthorizedFetch('/api/lounge-interaction', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, '대화 보호 서버');
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) throw new LoungeApiError(
    typeof payload?.error === 'string' ? payload.error : 'AI 대화 보호 연결을 다시 확인해 주세요.',
    typeof payload?.code === 'string' ? payload.code : `lounge_interaction_http_${response.status}`,
    typeof payload?.retryable === 'boolean' ? payload.retryable : response.status === 429 || response.status >= 500,
    typeof payload?.retryAfterSeconds === 'number' && payload.retryAfterSeconds > 0 ? payload.retryAfterSeconds : 60,
  );
  return payload as { skipped?: boolean; voiceSyncPending?: boolean; question_queued?: boolean };
}
async function apiRequest(body: Record<string, unknown>, signal?: AbortSignal, streaming = false) {
  if (body.action === 'host' && streaming) return withLoungeHostDeadline(active => readApiResponse(body, active, streaming), signal);
  return readApiResponse(body, signal, streaming);
}
async function readApiResponse(body: Record<string, unknown>, signal?: AbortSignal, streaming = false) {
  const source = body.action === 'transcribe' ? '발언 전사 서버' : body.action === 'prepare' ? '자료 준비 서버' : body.action === 'topics' ? '주제 추천 서버' : '사회자 서버';
  const response = await loungeAuthorizedFetch('/api/lounge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal }, source);
  if (response.ok && streaming && response.headers.get('content-type')?.includes('application/x-ndjson') && response.body) return { stream: response.body };
  const payload = await response.json().catch(() => null);
  const headerDelay = Number(response.headers.get('retry-after'));
  // An answer without our JSON came from the hosting platform (a crashed or hung function), not from the lounge: it says
  // its status so it can be told apart, and it is tried again soon instead of a minute later.
  const platformFailure = !payload && response.status >= 500;
  const delay = headerDelay > 0 && Number.isFinite(headerDelay) ? Math.ceil(headerDelay) : platformFailure ? 10 : 60;
  if (!response.ok) throw new LoungeApiError(
    typeof payload?.error === 'string' ? payload.error : response.status === 429 ? '요청이 잠시 몰렸어요. 잠시 기다린 뒤 다시 시도해 주세요.' : `사회자 연결이 잠시 어려워요(서버 ${response.status}). 다시 시도해 주세요.`,
    typeof payload?.code === 'string' ? payload.code : `lounge_http_${response.status}`,
    typeof payload?.retryable === 'boolean' ? payload.retryable : response.status === 429 || response.status >= 500,
    typeof payload?.retryAfterSeconds === 'number' && payload.retryAfterSeconds > 0 ? payload.retryAfterSeconds : delay,
  );
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new LoungeApiError('사회자 응답이 비어 있거나 불완전해요. 잠시 뒤 다시 시도해 주세요.', 'lounge_invalid_response');
  return payload;
}
/**
 * A response that began with the `transcribed` event of a chained call (see transcribeLoungeAudio): the rest of the
 * stream, which is the character's reply as the host request sends it. Null when the response is not one.
 */
async function replyAfterTranscript(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader();
  let held = new Uint8Array(0);
  for (;;) {
    const { done, value } = await reader.read();
    if (done || !value) return null;
    const joined = new Uint8Array(held.length + value.length); joined.set(held); joined.set(value, held.length); held = joined;
    const end = held.indexOf(10);
    if (end < 0) continue;
    let lead: { type?: string } | null = null;
    try { lead = JSON.parse(new TextDecoder().decode(held.slice(0, end))); } catch { /* not ours */ }
    if (lead?.type !== 'transcribed') { void reader.cancel().catch(() => {}); return null; }
    const rest = held.slice(end + 1);
    return new ReadableStream<Uint8Array>({
      start(controller) { if (rest.length) controller.enqueue(rest); },
      async pull(controller) { const next = await reader.read(); if (next.done) controller.close(); else controller.enqueue(next.value); },
      cancel(reason) { return reader.cancel(reason); },
    });
  }
}
/**
 * Sends a recording to be written down and saved. With `reply` (a call that is ready to be answered) the server also
 * starts the character's reply in the same request, and `stream` is that reply; without a stream the page asks for the
 * reply itself, as it always did.
 */
/** `anyLanguage`: an English lesson, heard in whatever language is spoken (Korean is set otherwise). */
export async function transcribeLoungeAudio(roomId: string, audio: Blob, signal?: AbortSignal, turnId?: string, reply = false, anyLanguage = false) {
  const encoded = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.onerror = reject; reader.readAsDataURL(audio); });
  const result = await apiRequest({ action: 'transcribe', roomId, audio: encoded, mimeType: audio.type, ...(anyLanguage ? { language: 'auto' } : {}), ...(turnId ? { turnId } : {}), ...(reply ? { reply: { ...(loadLoungeInnerVoice() === 'off' ? { innerVoice: 'off' } : {}) } } : {}) }, signal, reply) as { posted?: boolean; stream?: ReadableStream<Uint8Array> };
  if (!result.stream) return { posted: result.posted } as { posted?: boolean; stream?: ReadableStream<Uint8Array> };
  const rest = await replyAfterTranscript(result.stream);
  return rest ? { posted: true, stream: rest } : { posted: true };
}
export const requestLoungeHost = (roomId: string, reason: LoungeHostReason, signal?: AbortSignal, requestKind?: LoungeHelpKind, speech?: LoungeSpeechEngine, callStart = false) => apiRequest({ action: 'host', roomId, reason, stream: true, ...(requestKind ? { requestKind } : {}), ...(speech ? { speech } : {}), ...(callStart ? { callStart: true } : {}), ...(loadLoungeInnerVoice() === 'off' ? { innerVoice: 'off' } : {}) }, signal, true) as Promise<{ stream?: ReadableStream<Uint8Array>; skipped?: boolean; audio?: string; text?: string; audioError?: boolean }>;
/**
 * Whether a chat shows the character's inner voice below its reply (대화 설정 › 속마음, this browser; shown until hidden).
 * Hidden, the replies are written without one and the thought shows in what is said and done instead (engine v4).
 */
const innerVoiceKey = 'lounge.innerVoice';
export function loadLoungeInnerVoice(): 'on' | 'off' {
  try { return localStorage.getItem(innerVoiceKey) === 'off' ? 'off' : 'on'; } catch { return 'on'; }
}
export function saveLoungeInnerVoice(value: 'on' | 'off') { try { localStorage.setItem(innerVoiceKey, value); } catch { /* the choice lasts for this page */ } }
/** Three replies the member could say next in a one-to-one conversation. */
/** 영어 수업: the expressions for a situation the member told, saved in their 단어장 (see loungeLesson.ts). */
export const requestLoungeLessonSituation = (roomId: string, situation: string) => apiRequest({ action: 'lesson-situation', roomId, situation }) as Promise<{ title: string; items: import('./loungeLesson').LoungeLessonItem[] }>;
/** 영어 수업: expressions written for the goal just saved, which lead the lesson (2026-12-01). */
export const requestLoungeLessonGoal = (roomId: string) => apiRequest({ action: 'lesson-goal', roomId }) as Promise<{ title: string; items: import('./loungeLesson').LoungeLessonItem[] }>;
/** 영어 수업 학습 보드: importance, difficulty and a situation written for the member's expressions that have none yet. */
/** 실전 훈련: a new negotiation or interview in the member's training room (see loungeTraining.ts); returns the room's new state. */
/** 클래스: the assignment, site or work the member picked on the class board (see loungeClass.ts); returns the room's new state. */
/** 받아쓰기: a recording from the message box's mic, written down and handed back (nothing is posted). */
export async function dictateLoungeAudio(roomId: string, audio: Blob, anyLanguage = false) {
  const encoded = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(',')[1] ?? ''); reader.onerror = reject; reader.readAsDataURL(audio); });
  const result = await apiRequest({ action: 'dictate', roomId, audio: encoded, mimeType: audio.type, ...(anyLanguage ? { language: 'auto' } : {}) }) as { text?: string };
  return typeof result.text === 'string' ? result.text : '';
}
export const requestLoungeClassPick = (roomId: string, item: string) => apiRequest({ action: 'class-pick', roomId, item }) as Promise<{ state: unknown }>;
/** 문화기행: the viewing point of the current site the member went to. */
export const requestLoungeClassSpot = (roomId: string, spot: string) => apiRequest({ action: 'class-pick', roomId, spot }) as Promise<{ state: unknown }>;
export const startLoungeTraining = (roomId: string, setup: Record<string, unknown>) => apiRequest({ action: 'training-start', roomId, setup }) as Promise<{ state: unknown }>;
/** 영어 수업 학습 보드: an expression's situation written over, or taken off with an empty one. */
export const requestLoungeLessonSituationEdit = (roomId: string, itemId: string, situation: string) => apiRequest({ action: 'lesson-situation-edit', roomId, itemId, situation }) as Promise<{ ok: boolean }>;
export const requestLoungeLessonEnrich = (roomId: string) => apiRequest({ action: 'lesson-enrich', roomId }) as Promise<{ updated: number }>;
/** 영어 수업: start today's 진도 or 복습 queue. */
export const requestLoungeLessonMode = (roomId: string, mode: 'learn' | 'review') => apiRequest({ action: 'lesson-mode', roomId, mode }) as Promise<{ state: unknown; mode: 'learn' | 'review' }>;
/** 영어 수업 학습 보드: 지난 표현 훑기 results (알고 있음→내 것 / 헷갈림 / 모름 / 삭제). */
export const requestLoungeLessonSkim = (roomId: string, verdicts: Array<{ id: string; verdict: 'known' | 'unsure' | 'unknown' | 'delete' }>) =>
  apiRequest({ action: 'lesson-skim', roomId, verdicts }) as Promise<{ known: number; queued: number; deleted: number; skim: string[]; state: unknown }>;
export const suggestLoungeReplies = (roomId: string) => apiRequest({ action: 'replies', roomId }) as Promise<{ replies?: string[] }>;
/**
 * A photo from the character in the member's one-to-one room: `request` when the member asked, `character` when the
 * character sends one on their own. Takes 20 to 60 seconds. `skipped` means the character's own photos for today are used up.
 */
export async function requestLoungePhoto(roomId: string, source: 'request' | 'character', request?: string) {
  const response = await loungeAuthorizedFetch('/api/lounge-images', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'photo', roomId, source, ...(request ? { request: request.slice(0, 500) } : {}) }) }, '사진 서버');
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new LoungeApiError(typeof payload?.error === 'string' ? payload.error : '사진을 받지 못했어요. 잠시 뒤 다시 시도해 주세요.', typeof payload?.code === 'string' ? payload.code : `lounge_photo_http_${response.status}`, payload?.retryable !== false, 10);
  return payload as { post?: LoungeCharacterPost; left?: number; skipped?: boolean };
}
/** Deletes a photo the character sent: the picture is removed and it shows nowhere; the day's count is not given back. */
export async function deleteLoungePhoto(postId: string) {
  const response = await loungeAuthorizedFetch('/api/lounge-images', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'delete-photo', postId }) }, '사진 서버');
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new LoungeApiError(typeof payload?.error === 'string' ? payload.error : '사진을 지우지 못했어요. 잠시 뒤 다시 시도해 주세요.', typeof payload?.code === 'string' ? payload.code : `lounge_photo_http_${response.status}`, payload?.retryable !== false, 5);
}
/** The background of the member's own one-to-one conversation: one of the places, or null for the conversation's own. */
export const setLoungeRoomBackground = (roomId: string, theme: LoungeThemeId | null) => loungeRpc<void>('set_lounge_room_background', { p_room: roomId, p_theme: theme });
/**
 * The member's pick for their conversation's background: a place, the empty space or a shared scene, with the story
 * episode it is for. Before migration 20261129 only a place can be saved, the older way.
 */
export type LoungeBackgroundChoice = { theme: LoungeThemeId } | { blank: true } | { scene: string };
export async function chooseLoungeRoomBackground(roomId: string, choice: LoungeBackgroundChoice, episode?: number) {
  try {
    return await loungeRpc<unknown>('choose_lounge_room_background', { p_room: roomId, p_choice: { ...choice, ...(episode ? { episode } : {}) } });
  } catch (error) {
    if ('theme' in choice) return setLoungeRoomBackground(roomId, choice.theme);
    throw error;
  }
}
/** The background for where the conversation is now (a story's episode or the chat's scene): picked, or made and shared. */
/** `automatic`: the page asks because the place of the conversation changed; the server then only reuses a background that fits (see sceneBackground). */
export async function matchLoungeSceneBackground(roomId: string, automatic = false) {
  const response = await loungeAuthorizedFetch('/api/lounge-images', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'scene', roomId, ...(automatic ? { auto: true } : {}) }) }, '배경 서버');
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new LoungeApiError(typeof payload?.error === 'string' ? payload.error : '장면에 맞는 배경을 찾지 못했어요.', typeof payload?.code === 'string' ? payload.code : `lounge_scene_http_${response.status}`, payload?.retryable !== false, 10);
  return payload as { background: unknown };
}
/** The switch for the automatic follow of the scene in this chat (on until the member turns it off). */
export async function setLoungeSceneAuto(roomId: string, enabled: boolean) {
  const response = await loungeAuthorizedFetch('/api/lounge-images', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'scene_auto', roomId, enabled }) }, '배경 서버');
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new LoungeApiError(typeof payload?.error === 'string' ? payload.error : '설정을 바꾸지 못했어요.', typeof payload?.code === 'string' ? payload.code : `lounge_scene_auto_http_${response.status}`, false);
  return payload as { background: unknown; autoFollow: boolean };
}
/** A background made from the member's description (20 to 60 seconds). Returns the stored image and its signed address. */
export async function makeLoungeRoomBackground(roomId: string, prompt: string) {
  const response = await loungeAuthorizedFetch('/api/lounge-images', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'background', roomId, request: prompt.slice(0, 300) }) }, '배경 서버');
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new LoungeApiError(typeof payload?.error === 'string' ? payload.error : '배경을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.', typeof payload?.code === 'string' ? payload.code : `lounge_background_http_${response.status}`, payload?.retryable !== false, 10);
  return payload as { image: string; scene?: string; prompt: string; left?: number; reused?: boolean };
}
/** A refusal from the character maker, with the fields to fix. */
export class LoungeCharacterError extends LoungeApiError {
  problems: Array<{ field: string; message: string }>;
  constructor(message: string, code: string | undefined, problems: Array<{ field: string; message: string }> = []) { super(message, code, false, 10); this.problems = problems; }
}
async function loungeCharacterRequest<T>(body: Record<string, unknown>): Promise<T> {
  const response = await loungeAuthorizedFetch('/api/lounge-characters', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, '캐릭터 서버');
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new LoungeCharacterError(typeof payload?.error === 'string' ? payload.error : '요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.', typeof payload?.code === 'string' ? payload.code : `lounge_character_http_${response.status}`, Array.isArray(payload?.problems) ? payload.problems : []);
  return payload as T;
}
/** The AI writes the rest of a character from the member's few lines. Nothing is stored yet. */
export const draftLoungeCharacter = (basics: Pick<LoungeCustomSheet, 'name' | 'age' | 'gender' | 'job' | 'concept'>) =>
  loungeCharacterRequest<{ sheet: LoungeCustomSheet }>({ action: 'draft', ...basics });
export const saveLoungeCharacter = (character: { id?: string; sheet: LoungeCustomSheet; template: string; flirtation: boolean; voice: string; theme: string }) =>
  loungeCharacterRequest<{ character: LoungeCustomCharacterRow }>({ action: 'save', ...character });
/** The AI draws the portrait from the whole saved sheet (3 a month; the server counts and refuses). A draft is stored; choose it to make it the portrait. */
export const makeLoungeCharacterPortrait = (id: string) => loungeCharacterRequest<{ path: string; url: string; usage: LoungeCustomPortraitUsage }>({ action: 'portrait', id });
export const getLoungeCharacterPortraitUsage = () => loungeCharacterRequest<{ usage: LoungeCustomPortraitUsage }>({ action: 'usage' }).then(result => result.usage);
/** The AI writes the opening of the first conversation from the sheet. Nothing is stored. */
export const writeLoungeCharacterPrologue = (sheet: LoungeCustomSheet) =>
  loungeCharacterRequest<Pick<LoungeCustomSheet, 'prologue' | 'userRole' | 'storyRelationship' | 'storyPlace'>>({ action: 'prologue', sheet });
export const chooseLoungeCharacterPortrait = (id: string, path: string) => loungeCharacterRequest<{ character: LoungeCustomCharacterRow }>({ action: 'choose', id, path });
export const uploadLoungeCharacterPortrait = (id: string, image: string) => loungeCharacterRequest<{ character: LoungeCustomCharacterRow }>({ action: 'upload', id, image, consent: true });
/** The active stories (scenarios) a member can start with a character, in their order. Empty if none can be read. */
export async function listLoungeScenarios(characterId: string): Promise<LoungeScenarioRow[]> {
  const { data, error } = await supabase.from('lounge_scenarios').select('*').eq('character_id', characterId).order('sort').order('created_at');
  return error ? [] : (data ?? []) as LoungeScenarioRow[];
}
/** The title of every active story, by character, in the order the character page shows them (for the topic on the lobby cards). */
export async function listLoungeStoryTopics(): Promise<Record<string, string[]>> {
  const { data, error } = await supabase.from('lounge_scenarios').select('character_id,title,sort,created_at').order('sort').order('created_at');
  if (error) return {};
  const topics: Record<string, string[]> = {};
  for (const row of (data ?? []) as Array<{ character_id: string; title: string }>) (topics[row.character_id] ??= []).push(row.title);
  return topics;
}
/** Opens (or continues) a one-to-one chat in a scenario; returns the room id. */
/** `fresh` starts the story again from its prologue in a new room (migration 20261201); otherwise the last room of it goes on. */
export const startLoungeScenario = (id: string, nickname: string, note?: string, fresh = false) => loungeRpc<string>('start_lounge_scenario', { p_scenario: id, p_nickname: nickname, ...(note?.trim() ? { p_note: note.trim() } : {}), ...(fresh ? { p_fresh: true } : {}) });
/** Opens (or continues) a one-to-one chat with a member's character; returns the room id. */
/** A member's one-to-one conversation in their chat list: the latest with each character they have talked with. */
export type LoungeChatSummary = { room_id: string; character_id: string; story: string | null; last_text: string; last_kind: string; last_at: string; open: boolean; character_name: string | null; character_portrait: string | null };
/** The member's chats, without the characters taken off the site (loungeWithdrawnHostIds). */
export const listLoungeChats = async () => (await loungeRpc<LoungeChatSummary[]>('list_my_lounge_chats', {})).filter(chat => !isLoungeWithdrawnHost(chat.character_id));
/** Deletes the conversation and resets this character's memory and relationship. */
export const deleteLoungeChat = (roomId: string) => loungeRpc<boolean>('delete_lounge_chat', { p_room: roomId });
/** Opens a member's own one-to-one conversation again and returns the room to open (a long one goes on in a new room). */
export const resumeLoungeChat = (roomId: string) => loungeRpc<string>('resume_lounge_chat', { p_room: roomId });
export const startLoungeCustomChat = (id: string, nickname: string) => loungeRpc<string>('start_lounge_custom_chat', { p_character: id, p_nickname: nickname });
export const setLoungeCustomStatus = (id: string, action: 'submit' | 'private' | 'delete') => loungeRpc<string>('set_lounge_custom_character_status', { p_character: id, p_action: action });
export type LoungePhotoUsage = { enabled: boolean; daily: number; used: number };
export const getMyLoungePhotoUsage = () => loungeRpc<LoungePhotoUsage | null>('get_my_lounge_photo_usage', {});
/** The conversation model of the member's own one-to-one room (src/lib/loungeModels.ts). */
export const setLoungeModel = (roomId: string, model: string) => loungeRpc<string>('set_voice_lounge_model', { p_room: roomId, p_model: model });
/** Turns the character's voice on or off in the member's own one-to-one room; off, the talk is a chat. */
export const setLoungeVoice = (roomId: string, on: boolean) => loungeRpc<boolean>('set_voice_lounge_voice', { p_room: roomId, p_on: on });
/** Scheduled calls (loungeScheduledCall.ts): the member's times with one character, and whether they may use them. */
export const getLoungeCalls = (character: string) => loungeRpc<{ allowed: boolean; items: LoungeCallSchedule[] }>('get_lounge_calls', { p_character: character });
export const saveLoungeCall = (character: string, call: { id?: string; time: string; days: number[]; enabled: boolean }) => loungeRpc<string>('save_lounge_call', { p_id: call.id ?? null, p_character: character, p_time: call.time, p_days: call.days, p_enabled: call.enabled });
export const deleteLoungeCall = (id: string) => loungeRpc<void>('delete_lounge_call', { p_id: id });
export const markLoungeCallPhone = (token: string) => loungeRpc<boolean>('mark_push_token_calls', { p_token: token });
export const testLoungeCall = (character: string) => loungeRpc<string>('test_lounge_call', { p_character: character });
/** The member picked up: the room of the call, or null when the ring is over. */
export const answerLoungeCall = (ring: string, roomId: string, attempt: string, nickname: string) =>
  loungeRpc<{ room: LoungeRoom; greeted: boolean; latestMessage: number } | null>('connect_lounge_call', { p_ring: ring, p_room: roomId, p_attempt: attempt, p_nickname: nickname });
export const disconnectLoungeCall = (ring: string, roomId: string, attempt: string) =>
  loungeRpc<void>('disconnect_lounge_call', { p_ring: ring, p_room: roomId, p_attempt: attempt });
export const requestLoungeCallGreeting = (ring: string, roomId: string, attempt: string, character: string, signal: AbortSignal) =>
  apiRequest({ action: 'call-greeting', ring, roomId, attempt, character }, signal) as Promise<{ ready: boolean; casual?: boolean }>;
export const endLoungeCall = (roomId: string) => loungeRpc<void>('end_lounge_call', { p_room: roomId });
/** Puts text into the conversation as the member's own turn, like a spoken one. */
export const postLoungeText = (roomId: string, text: string) => loungeRpc<void>('post_voice_lounge_message', { p_room: roomId, p_text: text.trim().slice(0, 1200) });
export const suggestLoungeTopics = (roomId: string) => apiRequest({ action: 'topics', roomId }) as Promise<{ topics?: string[]; skipped?: boolean }>;
/** What a member has left in each premium voice engine this month (characters), from the server. */
export type LoungeSpeechUsage = Record<string, { available: boolean; member: boolean; allowed: boolean; used: number; left: number; limit: number; unavailable?: boolean; reason?: 'member' | 'total' }>;
/** The month's time in voice calls, by the minutes actually spent (not characters), and what the plan allows. */
export type LoungeCallUsage = { usedSeconds: number; limitMinutes: number | null; plan: 'plus' | 'pro' | null; enforced: boolean; exhausted: boolean; unlimited?: boolean; tester?: boolean };
export const loadLoungeSpeechUsage = (roomId: string) => apiRequest({ action: 'speech', roomId }) as Promise<{ engines: LoungeSpeechUsage; call?: LoungeCallUsage | null }>;
/** One tick of a voice call, every 30 seconds while it is connected (`start` for the first of a call): the server adds the time. */
export const tickLoungeCall = (roomId: string, start = false) => apiRequest({ action: 'call-tick', roomId, ...(start ? { start: true } : {}) }) as Promise<{ call?: LoungeCallUsage | null }>;
/** The month's seconds of message voices (음성으로 듣기) and the limit; null when there is none. */
export type LoungeMessageVoiceUsage = { usedSeconds: number; limitSeconds: number | null };
/** A reply of the character read aloud: the voice made once and kept with the message (an address that lasts an hour). */
export const loadLoungeMessageVoice = (roomId: string, messageId: number) => apiRequest({ action: 'message-voice', roomId, messageId }) as Promise<{ url: string; seconds: number; usage: LoungeMessageVoiceUsage }>;
export const loadLoungeMessageVoiceUsage = (roomId: string) => apiRequest({ action: 'message-voice', roomId }) as Promise<{ usage: LoungeMessageVoiceUsage }>;
/** Goes back to before a message (one of the last 10): it and what came after are gone, and the character no longer knows them. */
export const rewindLoungeChat = (roomId: string, messageId: number, regenerate = false) => apiRequest({ action: 'rewind', roomId, messageId, ...(regenerate ? { regenerate: true } : {}) }) as Promise<{ from: number; removed: number }>;
export const loadLoungeRelationship = (roomId: string) => apiRequest({ action: 'relationship', roomId }) as Promise<{ enabled: boolean; relationship?: RelationshipView }>;
const topicPreparations = new Map<string, Promise<{ skipped?: boolean; study?: LoungeTopicStudy }>>();
export function prepareLoungeTopic(roomId: string) {
  const pending = topicPreparations.get(roomId);
  if (pending) return pending;
  const preparation = (apiRequest({ action: 'prepare', roomId }) as Promise<{ skipped?: boolean; study?: LoungeTopicStudy }>).finally(() => {
    if (topicPreparations.get(roomId) === preparation) topicPreparations.delete(roomId);
  });
  topicPreparations.set(roomId, preparation);
  return preparation;
}

/** What a character remembers of the member, the relationship's important events and its timeline (migration 20261128). */
export type LoungeMemoryItem = { id: string; kind: string; summary: string; follow_up: string | null; importance: number; created_at: string; updated_at: string; /** Pinned: in every reply (migration 20270103). */ pinned?: boolean };
export type LoungeRelationshipEvent = { type: string; summary: string; at: string; importance: number; turn: number };
export type LoungeMemoryBook = {
  memories: LoungeMemoryItem[];
  conversation?: Array<{ id: string; kind: string; summary: string; status: string }>;
  relationship: { stage: string; events: LoungeRelationshipEvent[]; started_at: string; turn_count: number; last_at: string | null } | null;
  milestones: Array<{ from: string | null; to: string; at: string }>;
  limit: number;
};
export const getMyLoungeMemory = (characterId: string) => loungeRpc<LoungeMemoryBook | null>('get_my_lounge_memory', { p_character: characterId });
export const editMyLoungeMemory = (id: string, summary: string, followUp: string) => loungeRpc<boolean>('edit_my_lounge_memory', { p_id: id, p_summary: summary, p_follow_up: followUp });
export const forgetMyLoungeMemory = (id: string) => loungeRpc<boolean>('forget_my_lounge_memory', { p_id: id });
/** Pins a memory (up to five in a conversation) so the character keeps it in every reply, or unpins it. */
export const pinMyLoungeMemory = (id: string, pinned: boolean) => loungeRpc<boolean>('pin_my_lounge_memory', { p_id: id, p_pinned: pinned });
export const loungePinnedMemoryLimit = 5;
export const addMyLoungeMemory = (characterId: string, kind: string, summary: string, followUp: string) => loungeRpc<string>('add_my_lounge_memory', { p_character: characterId, p_kind: kind, p_summary: summary, p_follow_up: followUp });
/** What the character carries of this room (2026-11-18): the summary lines, the agreements and feelings, and what is on her mind. The member can forget any of it. */
export type LoungeRoomMemory = { summary: Array<{ id: string; text: string }>; items: Array<{ id: string; kind: string; summary: string }>; lingering?: string; next_intent?: string };
export const loadLoungeRoomMemory = (roomId: string) => apiRequest({ action: 'room-memory', roomId }) as Promise<LoungeRoomMemory>;
export const forgetLoungeRoomMemory = (roomId: string, target: 'summary' | 'item' | 'lingering' | 'next_intent', id?: string) => apiRequest({ action: 'room-memory-forget', roomId, target, ...(id !== undefined ? { id } : {}) }) as Promise<LoungeRoomMemory>;
export const forgetMyLoungeEvent = (characterId: string, at: string, summary: string) => loungeRpc<boolean>('forget_my_lounge_event', { p_character: characterId, p_at: at, p_summary: summary });

/** The member's personas (see loungePersonas.ts). Before migration 20261128 the table is missing and this says so. */
const personaFailure = (error: { message?: string; code?: string }) => /schema cache|does not exist|Could not find|42P01/i.test(`${error.message} ${error.code}`)
  ? new Error('페르소나 기능을 준비하고 있어요. 잠시 뒤 다시 시도해 주세요.')
  : new Error(/다섯 개/.test(error.message ?? '') ? '페르소나는 다섯 개까지 만들 수 있어요.' : '페르소나를 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
const personaColumns = 'id,title,call_name,job,personality,details,story_character,story,is_default';
const personaColumnsBefore = 'id,title,call_name,job,personality,details,is_default';
/** Before migration 20261208000300 the narrative columns are missing: the personas still read and save without them. */
const missingStoryColumns = (error: { message?: string; code?: string } | null) => Boolean(error && /story/.test(`${error.message}`) && /column|schema cache|42703|PGRST204/i.test(`${error.message} ${error.code}`));
export async function listMyLoungePersonas() {
  const read = (columns: string) => supabase.from('lounge_member_personas').select(columns).order('created_at');
  let result = await read(personaColumns);
  if (missingStoryColumns(result.error)) result = await read(personaColumnsBefore);
  if (result.error) throw personaFailure(result.error);
  return (result.data ?? []) as unknown as LoungeMemberPersonaRow[];
}
export async function saveMyLoungePersona(persona: Omit<LoungeMemberPersonaRow, 'id'> & { id?: string }) {
  const { id, ...all } = persona;
  const write = async (fields: Record<string, unknown>, columns: string) => id
    ? await supabase.from('lounge_member_personas').update(fields).eq('id', id).select(columns).single()
    : await supabase.from('lounge_member_personas').insert(fields).select(columns).single();
  let result = await write(all, personaColumns);
  if (missingStoryColumns(result.error)) {
    if (all.story?.trim()) throw new Error('캐릭터와의 서사는 업데이트가 끝난 뒤 저장할 수 있어요. 잠시 뒤 다시 시도해 주세요.');
    const before: Record<string, unknown> = { ...all };
    delete before.story_character; delete before.story;
    result = await write(before, personaColumnsBefore);
  }
  if (result.error) throw personaFailure(result.error);
  return result.data as unknown as LoungeMemberPersonaRow;
}
export async function deleteMyLoungePersona(id: string) {
  const { error } = await supabase.from('lounge_member_personas').delete().eq('id', id);
  if (error) throw personaFailure(error);
}
/** The persona of one's own one-to-one room: one of one's personas, none, or (both empty) the default. */
export const setLoungeRoomPersona = (roomId: string, personaId: string | null, none = false) => loungeRpc<Record<string, unknown> | null>('set_lounge_room_persona', { p_room: roomId, p_persona: personaId, p_none: none });

/** What PortOne.requestPayment is called with (the server sets every value, the price included). */
export type LoungePaymentOrder = {
  oid: string;
  request: {
    storeId: string; channelKey: string; paymentId: string; orderName: string; totalAmount: number; currency: 'KRW'; payMethod: 'CARD' | 'EASY_PAY';
    easyPay?: { easyPayProvider: 'NAVERPAY' | 'KAKAOPAY' | 'TOSSPAY' };
    customer: { fullName: string; email: string; phoneNumber?: string }; redirectUrl: string; noticeUrls: string[];
  };
};

/** Opens a pending order for a plan; the server sets the price and returns the request for the PortOne (KG Inicis) payment window. */
export async function createLoungePayment(plan: string, term: 'month' | 'year', device: 'pc' | 'mobile', phone?: string, method = 'card'): Promise<LoungePaymentOrder> {
  const response = await loungeAuthorizedFetch('/api/payments?action=create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan, term, device, phone, method }) }, '결제 서버');
  const body = await response.json().catch(() => ({})) as LoungePaymentOrder & { error?: string; code?: string };
  if (!response.ok) throw new LoungeApiError(body.error || '결제를 준비하지 못했어요.', body.code || 'lounge_payment_failed', false);
  return body;
}

export type LoungePaymentSettled = { result: 'success'; oid: string } | { result: 'fail'; oid?: string; message: string };
/** After the payment window: the server looks the payment up at PortOne and records it (no sign-in needed; it only reads PortOne). */
export async function completeLoungePayment(paymentId: string, code?: string, message?: string): Promise<LoungePaymentSettled> {
  const response = await fetch('/api/payments?action=complete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ paymentId, code, message }) });
  const body = await response.json().catch(() => ({})) as LoungePaymentSettled & { error?: string };
  if (!response.ok) throw new LoungeApiError(body.error || '결제를 확인하지 못했어요.', 'lounge_payment_complete_failed', true);
  return body;
}

/** The plan the member has now (the latest paid one that has not ended) and whether it can be cancelled with a refund. */
export type LoungePlanStatus = { oid: string; plan: string; amount: number; paidAt: string | null; periodEnd: string; refundable: boolean; reason?: 'late' | 'used'; message?: string; canCancel: boolean };
export async function getLoungePlanStatus(): Promise<LoungePlanStatus | null> {
  const response = await loungeAuthorizedFetch('/api/payments?action=status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }, '결제 서버');
  const body = await response.json().catch(() => ({})) as { order?: LoungePlanStatus | null; error?: string; code?: string };
  if (!response.ok) throw new LoungeApiError(body.error || '이용권을 불러오지 못했어요.', body.code || 'lounge_plan_status_failed', false);
  return body.order ?? null;
}

/** Cancels the plan and refunds the card; the server checks the refund terms again and refuses when they are not met. */
/** Reasons a member can give when reporting a character's reply (the keys are what the database accepts). */
export const loungeReportReasons = [
  { key: 'sexual', label: '불쾌한 성적 표현' }, { key: 'violence', label: '폭력·자해' }, { key: 'hate', label: '혐오·괴롭힘' },
  { key: 'false_info', label: '사실과 다른 정보' }, { key: 'other', label: '기타' },
] as const;
export type LoungeReportReason = typeof loungeReportReasons[number]['key'];

/** Reports a character's reply (migration 20261212000000: report_lounge_message). */
export async function reportLoungeMessage(messageId: number, reason: LoungeReportReason, detail: string): Promise<void> {
  const { error } = await supabase.rpc('report_lounge_message', { p_message_id: messageId, p_reason: reason, p_detail: detail.trim().slice(0, 500) });
  if (!error) return;
  const missing = /report_lounge_message|schema cache|could not find/i.test(error.message);
  throw new LoungeApiError(missing ? '신고 기능을 준비하고 있어요. 잠시 뒤 다시 시도해 주세요.' : error.message || '신고를 접수하지 못했어요.', 'lounge_report_failed', false);
}

/** Whether characters may reach out first to this member (migration 20261214000000); on until the member turns it off. */
export async function getLoungeReachOut(): Promise<boolean> {
  const { data, error } = await supabase.rpc('get_reach_out');
  if (error) throw new LoungeApiError(error.message, 'lounge_reach_out_failed', false);
  return data !== false;
}
export async function setLoungeReachOut(enabled: boolean): Promise<void> {
  const { error } = await supabase.rpc('set_reach_out', { p_enabled: enabled });
  if (error) throw new LoungeApiError(/set_reach_out|schema cache|could not find/i.test(error.message) ? '설정을 준비하고 있어요. 잠시 뒤 다시 시도해 주세요.' : error.message, 'lounge_reach_out_failed', false);
}

/** When the member confirmed adult mode on the app (null = not yet). Web does not need this. */
export async function getLoungeAdultStatus(): Promise<string | null> {
  const { data, error } = await supabase.rpc('lounge_adult_status');
  if (error) throw new LoungeApiError(/lounge_adult_status|schema cache|could not find/i.test(error.message) ? '성인 인증을 준비하고 있어요. 잠시 뒤 다시 시도해 주세요.' : error.message, 'lounge_adult_status_failed', false);
  return typeof data === 'string' && data ? data : null;
}

/** Confirms the member is 18+ once; unlocks adult mode in the store app. */
export async function confirmLoungeAdult(): Promise<string> {
  const { data, error } = await supabase.rpc('confirm_lounge_adult', { p_method: 'self' });
  if (error) throw new LoungeApiError(/confirm_lounge_adult|schema cache|could not find/i.test(error.message) ? '성인 인증을 준비하고 있어요. 잠시 뒤 다시 시도해 주세요.' : error.message, 'lounge_adult_confirm_failed', false);
  if (typeof data !== 'string' || !data) throw new LoungeApiError('성인 인증을 완료하지 못했어요.', 'lounge_adult_confirm_failed', false);
  return data;
}

/** Deletes the member's own account and everything with it; a running paid plan must be accepted (acceptPaid). */
export async function deleteLoungeAccount(acceptPaid: boolean): Promise<void> {
  const response = await loungeAuthorizedFetch('/api/account?action=delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ acceptPaid }) }, '계정 서버');
  const body = await response.json().catch(() => ({})) as { error?: string; code?: string };
  if (!response.ok) throw new LoungeApiError(body.error || '계정을 삭제하지 못했어요.', body.code || 'lounge_account_delete_failed', false);
}

export async function cancelLoungePlan(oid: string): Promise<{ amount: number }> {
  const response = await loungeAuthorizedFetch('/api/payments?action=cancel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ oid }) }, '결제 서버');
  const body = await response.json().catch(() => ({})) as { amount?: number; error?: string; code?: string };
  if (!response.ok) throw new LoungeApiError(body.error || '이용권을 취소하지 못했어요.', body.code || 'lounge_plan_cancel_failed', false);
  return { amount: body.amount ?? 0 };
}
