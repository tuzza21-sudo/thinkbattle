import { supabase } from './supabase';
import { loungeLessonLevel, loungeLessonPurposeColumn, parseLoungeLessonWords, readLoungeLessonProfile, type LoungeLessonItem, type LoungeLessonLevel, type LoungeLessonMode, type LoungeLessonProfile, type LoungeLessonSkimVerdict } from './loungeLesson';
import { requestLoungeLessonEnrich, requestLoungeLessonGoal, requestLoungeLessonMode, requestLoungeLessonSituation, requestLoungeLessonSituationEdit, requestLoungeLessonSkim } from './loungeApi';

/** A correction from a lesson (lounge_english_attempts): what the member said and how it reads better. */
export type LoungeLessonNote = { id: number; said: string; better: string; polished: string; why: string; verdict: string; created_at: string; item_id: string | null;
  /** As said to a close friend (차유진's lessons, migration 20270129000000; absent before it). */
  casual?: string };
/** goalSaved: the member has saved a goal once; a new day's lesson then starts on it without asking again. */
export type LoungeLessonBook = { items: LoungeLessonItem[]; notes: LoungeLessonNote[]; level: LoungeLessonLevel; profile: LoungeLessonProfile; goalSaved: boolean };
/** What a lesson made of one thing the member said (rows of lounge_english_attempts with the same words). */
export type LoungeLessonAttempt = LoungeLessonNote & { room_id: string | null };

const failed = (error: { message?: string; code?: string } | null) => {
  if (!error) return;
  // Before migration 20270116000000 the tables are not there.
  if (error.code === '42P01' || error.code === 'PGRST205') throw new Error('영어 수업은 곧 열려요. 조금만 기다려 주세요.');
  if (error.message?.includes('단어장')) throw new Error(error.message);
  // Before migration 20270118000000 an expression has no mark to learn first.
  if (error.code === 'PGRST204' || error.code === '42703' || error.code === '42501') throw new Error('우선 학습 표시는 곧 열려요. 조금만 기다려 주세요.');
  throw new Error('잠시 연결이 어려워요. 다시 시도해 주세요.');
};

const noteColumns = 'id,said,better,polished,why,verdict,created_at,item_id';
/** A select with the casual column, and without it when it is not there yet (before migration 20270129000000). */
const missingColumn = (error: { code?: string } | null) => error?.code === '42703' || error?.code === 'PGRST204';

/**
 * The corrections of past lessons: those with a better sentence, and (차유진's) those with only the friend's line, the
 * words already right but stiff to a friend. Newest first, at most 200.
 */
async function loadNotes() {
  const [better, casual] = await Promise.all([
    supabase.from('lounge_english_attempts').select(`${noteColumns},casual`).neq('better', '').order('created_at', { ascending: false }).limit(200),
    supabase.from('lounge_english_attempts').select(`${noteColumns},casual`).neq('casual', '').order('created_at', { ascending: false }).limit(200),
  ]);
  if (missingColumn(better.error)) return supabase.from('lounge_english_attempts').select(noteColumns).neq('better', '').order('created_at', { ascending: false }).limit(200);
  if (better.error) return better;
  const byId = new Map([...(better.data ?? []), ...(casual.error ? [] : casual.data ?? [])].map(note => [note.id, note]));
  return { data: [...byId.values()].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 200), error: null };
}

/** The member's expressions, the latest corrections and their level (each member sees only their own rows). */
export async function loadLoungeLessonBook(): Promise<LoungeLessonBook> {
  const [items, notes, profile] = await Promise.all([
    supabase.from('lounge_english_items').select('*').order('created_at', { ascending: false }).limit(400),
    loadNotes(),
    supabase.from('lounge_english_profiles').select('*').maybeSingle(),
  ]);
  failed(items.error); failed(notes.error);
  const read = readLoungeLessonProfile(profile.data);
  return { items: (items.data ?? []) as LoungeLessonItem[], notes: (notes.data ?? []) as LoungeLessonNote[], level: read.level, profile: read, goalSaved: Boolean(profile.data) };
}

/** Adds the member's own expressions (one a line, "expression - 뜻"); one they already have is left as it is. Returns how many were new. */
export async function addLoungeLessonWords(text: string, level: LoungeLessonLevel) {
  const words = parseLoungeLessonWords(text);
  if (!words.length) throw new Error('영어 표현을 한 줄에 하나씩 적어 주세요. 예: come up with - 생각해 내다');
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) throw new Error('로그인이 필요해요.');
  const target = loungeLessonLevel(level).target;
  const { data, error } = await supabase.from('lounge_english_items')
    .upsert(words.map(word => ({ user_id: user.user!.id, expression: word.expression, meaning: word.meaning, level: target, source: 'mine' })), { onConflict: 'user_id,expression_key', ignoreDuplicates: true })
    .select('id');
  failed(error);
  return data?.length ?? 0;
}

export async function deleteLoungeLessonItem(id: string) {
  const { error } = await supabase.from('lounge_english_items').delete().eq('id', id);
  failed(error);
}

/** The session's goal, purpose and topics (migration 20270120000000; before it only the two older levels are kept). */
export async function setLoungeLessonProfile(profile: Pick<LoungeLessonProfile, 'level' | 'purposes' | 'topics'>) {
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) throw new Error('로그인이 필요해요.');
  const purpose = loungeLessonPurposeColumn(profile.purposes);
  const { error } = await supabase.from('lounge_english_profiles').upsert({ user_id: user.user.id, level: profile.level, purpose: purpose || null, topics: profile.topics, updated_at: new Date().toISOString() });
  if (!error) return;
  if (profile.level !== 'A2') { const older = await supabase.from('lounge_english_profiles').upsert({ user_id: user.user.id, level: profile.level, updated_at: new Date().toISOString() }); if (!older.error) return; }
  throw new Error('수업 목표 저장은 곧 열려요. 오늘은 고른 목표로 그대로 수업할게요.');
}

/** The moment an expression is used, as the member wrote it over; empty takes it off (the tutor then makes one up). */
export async function setLoungeLessonSituation(roomId: string, id: string, situation: string) {
  await requestLoungeLessonSituationEdit(roomId, id, situation.replace(/\s+/g, ' ').trim().slice(0, 300));
}

/**
 * Expressions read from the member's file (loungeLessonFile.ts), added as theirs in batches; one they have is left as it
 * is. A third column (where it is used) is kept when the database has the column (migration 20270117000000).
 */
export async function importLoungeLessonWords(words: ReadonlyArray<{ expression: string; meaning: string; situation: string }>, level: LoungeLessonLevel) {
  const { data: user } = await supabase.auth.getUser();
  if (!user.user) throw new Error('로그인이 필요해요.');
  const target = loungeLessonLevel(level).target;
  const withSituation = words.some(word => word.situation);
  const row = (word: { expression: string; meaning: string; situation: string }) => ({ user_id: user.user!.id, expression: word.expression, meaning: word.meaning, level: target, source: 'mine', ...(withSituation ? { situation: word.situation || null } : {}) });
  const put = (rows: ReturnType<typeof row>[]) => supabase.from('lounge_english_items').upsert(rows, { onConflict: 'user_id,expression_key', ignoreDuplicates: true }).select('id');
  // What happened to each word (2026-11-26: a file of 153 seemed not to go in): new, already in the list, or not taken.
  const result = { added: 0, existing: 0, failed: 0, reason: '' };
  for (let at = 0; at < words.length; at += 100) {
    const batch = words.slice(at, at + 100);
    const { data, error } = await put(batch.map(row));
    if (!error) { result.added += data?.length ?? 0; result.existing += batch.length - (data?.length ?? 0); continue; }
    // A batch that fails is tried a word at a time, so one bad row (or the list's limit) does not take the rest with it.
    for (const word of batch) {
      const one = await put([row(word)]);
      if (one.error) {
        result.failed++;
        if (!result.reason) result.reason = one.error.message?.includes('단어장') ? one.error.message : one.error.code === '42501' ? '권한이 없어요' : '저장하지 못했어요';
      } else if (one.data?.length) result.added++;
      else result.existing++;
    }
  }
  if (!result.added && !result.existing && result.failed) failed({ message: result.reason, code: '' });
  return result;
}

/** Expressions written for the goal just saved (purpose and topics); they lead the lesson. A failure leaves the lesson as it was. */
export async function makeLoungeLessonGoal(roomId: string) {
  return requestLoungeLessonGoal(roomId).catch(() => ({ title: '', items: [] }));
}

/** Expressions written for a situation the member told; they come first in the next lesson turn. */
export async function makeLoungeLessonSituation(roomId: string, situation: string) {
  return requestLoungeLessonSituation(roomId, situation);
}

/** Marks an expression to learn first, or takes the mark off (the learning board, migration 20270118000000). */
export async function setLoungeLessonFocus(id: string, focus: boolean) {
  const { data, error } = await supabase.from('lounge_english_items').update({ focus }).eq('id', id).select('id');
  failed(error);
  if (!data?.length) throw new Error('우선 학습 표시는 곧 열려요. 조금만 기다려 주세요.');
}

/** The lesson's judgement of what the member said in this room: newest first, for the feedback under their words. */
export async function loadLoungeLessonAttempts(roomId: string): Promise<LoungeLessonAttempt[]> {
  const select = (columns: string) => supabase.from('lounge_english_attempts').select(columns).eq('room_id', roomId).order('created_at', { ascending: false }).limit(120);
  const first = await select(`${noteColumns},room_id,casual`);
  const { data, error } = missingColumn(first.error) ? await select(`${noteColumns},room_id`) : first;
  failed(error);
  return (data ?? []) as unknown as LoungeLessonAttempt[];
}

/** Importance, difficulty and a situation for the expressions that have none yet; how many were filled in. */
export async function enrichLoungeLessonBook(roomId: string) {
  return (await requestLoungeLessonEnrich(roomId)).updated ?? 0;
}

/** Start or switch today's lesson to 진도 / 복습. */
export async function startLoungeLessonMode(roomId: string, mode: LoungeLessonMode) {
  return requestLoungeLessonMode(roomId, mode);
}

/** Save 지난 표현 훑기 taps and queue 헷갈림·모름 for review. */
export async function submitLoungeLessonSkim(roomId: string, verdicts: Array<{ id: string; verdict: LoungeLessonSkimVerdict }>) {
  return requestLoungeLessonSkim(roomId, verdicts);
}
