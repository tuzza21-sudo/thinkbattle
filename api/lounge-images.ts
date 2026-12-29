import { isLoungeCustomCharacterId, loungeThemes } from '../src/lib/lounge.js';
import { loungeDogyeomId } from '../src/lib/loungeDogyeom.js';
import { normalizeLoungeRoomScenario } from '../src/lib/loungeScenarios.js';
import { decideSceneFollow, readEngineScene, readSceneFollow, sceneForMatch } from '../src/lib/loungeSceneFollow.js';
import { loungeStoryEpisodeAt, loungeStoryEpisodesOn, normalizeLoungeStoryState } from '../src/lib/loungeStory.js';
import { isLoungeSuperAdmin } from '../src/lib/loungeAdmin.js';
import { loungePhotoMonthly, loungePhotoMonthlyFor } from '../src/lib/loungePlans.js';
import { loungeCustomPortraitUrl, registerLoungeCustomCharacterRow, type LoungeCustomCharacterRow } from '../src/lib/loungeCustomCharacters.js';
import { getLoungeCharacter, loungeCharacters, loungePersonaPrompt } from '../src/lib/loungeCharacters.js';
import { cleanSceneName, loungeBackgroundRequestKey, loungeSceneDailyTotal, loungeSceneImagePath, loungeSceneLibraryTarget, sceneLibraryLine, shortlistSceneBackgrounds, type SceneLibraryRow } from '../src/lib/loungePhotos.js';
import { type LoungeImageModel, loungeBackgroundDaily, loungeBackgroundImagePrompt, loungeBackgroundSize, loungePhotoBuckets, loungeSceneDaily, loungeSceneFromMemory, loungeSceneKey, loungeSceneMatchInstructions, loungeSceneMatchSchema, readLoungeSceneMatch, loungePhotoImagePrompt, loungePhotoModel, loungePhotoNow, loungePhotoReferences, loungePhotoSceneInstructions, loungePhotoSceneSchema, loungePhotoSize, readLoungePhotoScene } from '../src/lib/loungePhotos.js';
import { applyDecay, relationshipAsTold, getRelationshipConfig, relationshipFromRow, speechLevel, type RelationshipRow } from '../src/lib/relationship/index.js';

/**
 * Character photos (a Node function: a photo takes 20 to 60 seconds).
 * POST {action:'photo', roomId, source:'request'|'character', request?}: a photo for the member in their one-to-one room,
 *   within the daily allowance. The scene and the character's caption are written first, then the image is made from
 *   the character's reference photos and stored privately under the member's folder.
 * POST {action:'background', roomId, request}: a background made from the member's description, kept privately.
 * POST {action:'scene', roomId}: the background for where the conversation is now, from the places and the shared scenes
 *   or made and shared (see sceneBackground).
 * GET (Vercel cron, with CRON_SECRET): one public post from each character's day, at most once a day.
 */
type NodeRequest = { method?: string; url?: string; headers: Record<string, string | string[] | undefined>; body?: unknown };
type NodeResponse = { statusCode: number; setHeader: (name: string, value: string) => void; end: (body?: Uint8Array | string) => void };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const timed = (url: string, init: RequestInit, timeout = 20_000) => fetch(url, { ...init, signal: AbortSignal.timeout(timeout) });

class LoungePhotoError extends Error {
  status: number; code: string;
  constructor(message: string, status: number, code: string) { super(message); this.status = status; this.code = code; }
}
const claimRefusals: Record<string, [string, number, string]> = {
  denied: ['내 1:1 대화에서만 사진을 받을 수 있어요.', 403, 'lounge_photo_denied'],
  disabled: ['지금은 사진 기능을 잠시 쉬고 있어요.', 503, 'lounge_photo_disabled'],
  busy: ['사진을 하나 준비하고 있어요. 조금만 기다려 주세요.', 409, 'lounge_photo_busy'],
};

type Context = { base: string; service: string; key: string; origin: string };
const serviceHeaders = (context: Context, extra: Record<string, string> = {}) => ({ apikey: context.service, Authorization: `Bearer ${context.service}`, ...extra });

/** The scene and caption, written by the character. */
async function writeScene(context: Context, characterId: string, kind: 'chat' | 'daily', input: Record<string, unknown>) {
  const character = getLoungeCharacter(characterId);
  if (!character) throw new LoungePhotoError('사진을 보낼 인물을 찾지 못했어요.', 400, 'lounge_photo_character');
  const response = await timed('https://api.openai.com/v1/responses', { method: 'POST', headers: { Authorization: `Bearer ${context.key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({
    model: 'gpt-6-luna', reasoning: { effort: 'low' }, max_output_tokens: 700, store: false,
    instructions: `${loungePersonaPrompt(character)}\n${loungePhotoSceneInstructions(kind)}`,
    input: JSON.stringify(input),
    text: { format: { type: 'json_schema', name: 'lounge_photo_scene', strict: true, schema: loungePhotoSceneSchema } },
  }) }, 30_000);
  if (!response.ok) throw new LoungePhotoError('사진 장면을 정하지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502, 'lounge_photo_scene_failed');
  const result = await response.json() as { output?: Array<{ content?: Array<{ type: string; text?: string }> }> };
  const text = (result.output ?? []).flatMap(item => item.content ?? []).filter(part => part.type === 'output_text').map(part => part.text ?? '').join('');
  let scene;
  try { scene = readLoungePhotoScene(JSON.parse(text)); } catch { scene = undefined; }
  if (!scene) throw new LoungePhotoError('사진 장면을 정하지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502, 'lounge_photo_scene_invalid');
  return scene;
}

/** A made image: its bytes and type (GPT gives webp). */
type MadeImage = { bytes: Uint8Array<ArrayBuffer>; type: string; ext: string };
const webp = (bytes: Uint8Array<ArrayBuffer>): MadeImage => ({ bytes, type: 'image/webp', ext: 'webp' });
/** Every image is made at low quality (2026-11-16: no model or quality choice any more). */
const gptQuality = (_model?: LoungeImageModel) => 'low';

/** The image, made from the character's reference photos by the chosen model. */
async function makeImage(context: Context, characterId: string, scene: string, model: LoungeImageModel = 'gpt'): Promise<MadeImage> {
  const prompt = loungePhotoImagePrompt(characterId, scene);
  const references: Array<{ bytes: Uint8Array<ArrayBuffer>; type: string }> = [];
  for (const path of loungePhotoReferences(characterId)) {
    // House characters' photos are site files; a member's character's portrait is a full storage address.
    const reference = await timed(/^https?:\/\//.test(path) ? path : context.origin + path, {}).catch(() => null);
    if (!reference?.ok) continue;
    references.push({ bytes: new Uint8Array(await reference.arrayBuffer()), type: reference.headers.get('content-type')?.split(';')[0] || 'image/webp' });
  }
  // Without a reference the face would be a stranger's, so no photo is better than a wrong one.
  if (!references.length) throw new LoungePhotoError('인물 사진을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502, 'lounge_photo_reference');
  const form = new FormData();
  form.append('model', process.env.LOUNGE_IMAGE_MODEL || loungePhotoModel);
  form.append('prompt', prompt);
  references.forEach((item, index) => form.append('image[]', new Blob([item.bytes], { type: item.type }), 'reference-' + index + '.webp'));
  form.append('size', loungePhotoSize);
  form.append('quality', gptQuality(model));
  form.append('output_format', 'webp');
  form.append('output_compression', '82');
  const response = await timed('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${context.key}` }, body: form }, 150_000);
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: { code?: string; message?: string } } | null;
    console.warn('[Lounge photo] image failed', JSON.stringify({ status: response.status, code: payload?.error?.code }));
    if (payload?.error?.code === 'moderation_blocked' || /safety|moderation/i.test(payload?.error?.message ?? '')) throw new LoungePhotoError('이 장면은 사진으로 만들 수 없어요. 다른 장면으로 부탁해 주세요.', 422, 'lounge_photo_blocked');
    if (response.status === 429) throw new LoungePhotoError('사진 요청이 잠시 몰렸어요. 조금 뒤 다시 부탁해 주세요.', 429, 'lounge_photo_rate_limit');
    throw new LoungePhotoError('사진을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502, 'lounge_photo_failed');
  }
  const b64 = ((await response.json()) as { data?: Array<{ b64_json?: string }> }).data?.[0]?.b64_json;
  if (!b64) throw new LoungePhotoError('사진을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502, 'lounge_photo_empty');
  return webp(Uint8Array.from(atob(b64), character => character.charCodeAt(0)));
}

async function upload(context: Context, bucket: string, path: string, bytes: Uint8Array<ArrayBuffer>, type = 'image/webp') {
  const response = await timed(`${context.base}/storage/v1/object/${bucket}/${path}`, { method: 'POST', headers: serviceHeaders(context, { 'Content-Type': type, 'x-upsert': 'true' }), body: new Blob([bytes], { type }) }, 30_000);
  if (!response.ok) throw new LoungePhotoError('사진을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502, 'lounge_photo_storage');
}

/**
 * Deleting a photo the member was sent (2026-11-18): the picture goes from storage and the post loses its address, so it shows nowhere;
 * the row stays, so the day's and month's count is not given back by deleting.
 */
async function deletePhoto(context: Context, userId: string, postId: string) {
  const found = await timed(`${context.base}/rest/v1/lounge_character_posts?id=eq.${postId}&user_id=eq.${encodeURIComponent(userId)}&visibility=eq.private&select=id,image_path`, { headers: serviceHeaders(context) });
  const [post] = found.ok ? await found.json() as Array<{ id: string; image_path: string | null }> : [];
  if (!post) return json({ error: '이미 없는 사진이에요.', code: 'lounge_photo_gone', retryable: false }, 404);
  if (post.image_path) await timed(`${context.base}/storage/v1/object/${loungePhotoBuckets.private}/${post.image_path}`, { method: 'DELETE', headers: serviceHeaders(context) }).catch(() => undefined);
  const cleared = await timed(`${context.base}/rest/v1/lounge_character_posts?id=eq.${postId}&user_id=eq.${encodeURIComponent(userId)}`, { method: 'PATCH', headers: serviceHeaders(context, { 'Content-Type': 'application/json' }), body: JSON.stringify({ image_path: null }) });
  if (!cleared.ok) throw new LoungePhotoError('사진을 지우지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502, 'lounge_photo_delete');
  return json({ ok: true });
}

/**
 * The plan the photo limits go by (2026-11-07): 'admin' for the super admin, 'plus' or 'pro', null for a member without a
 * plan, and 'unknown' when the plan could not be read (then a photo the member asked for counts as Plus, and none is
 * sent first). A photo the character sends first is for Plus, Pro and the admin; one the member asked for is for every
 * member, within the month's number (loungePhotoMonthlyFor).
 */
async function photoPlan(context: Context, user: { id: string; email?: string }): Promise<string | null> {
  if (isLoungeSuperAdmin(user)) return 'admin';
  try {
    const response = await timed(`${context.base}/rest/v1/rpc/lounge_active_plan`, { method: 'POST', headers: serviceHeaders(context, { 'Content-Type': 'application/json' }), body: JSON.stringify({ p_user: user.id }) }, 5_000);
    if (!response.ok) return 'unknown';
    const plan = await response.json();
    return typeof plan === 'string' && plan ? plan : null;
  } catch { return 'unknown'; }
}

/** A photo for a member in their own one-to-one conversation. */
async function memberPhoto(context: Context, authorization: string, anon: string, userId: string, roomId: string, source: 'request' | 'character', request: string, model: LoungeImageModel, plan: string | null) {
  const rpc = async <T,>(name: string, args: Record<string, unknown>) => {
    const response = await timed(`${context.base}/rest/v1/rpc/${name}`, { method: 'POST', headers: serviceHeaders(context, { 'Content-Type': 'application/json' }), body: JSON.stringify(args) });
    if (!response.ok) throw new LoungePhotoError('사진 요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502, 'lounge_photo_rpc');
    return await response.json() as T;
  };
  // The month's number by plan; none for the super admin.
  const monthly = plan === 'admin' ? null : plan === 'unknown' ? loungePhotoMonthly.plus : loungePhotoMonthlyFor(plan);
  const claim = await rpc<{ state: string; id?: string; character?: string; left?: number; daily?: number; monthly?: number }>('claim_lounge_character_photo', { p_user: userId, p_room: roomId, p_source: source, p_scene: request, p_monthly: monthly });
  if (claim.state === 'character_limit' || (claim.state === 'month_limit' && source === 'character')) return json({ skipped: true });
  if (claim.state === 'month_limit') return json({ error: `이번 달 받을 수 있는 사진 ${claim.monthly ?? monthly ?? 0}장을 모두 받았어요. 다음 달에 다시 부탁하거나, 요금제에서 더 많은 장수를 확인해 보세요.`, code: 'lounge_photo_month_limit', retryable: false }, 429);
  if (claim.state === 'limit') return json({ error: `오늘 받을 수 있는 사진 ${claim.daily ?? 0}장을 모두 받았어요. 내일 다시 부탁해 주세요.`, code: 'lounge_photo_limit', retryable: false }, 429);
  if (claim.state !== 'claimed' || !claim.id || !claim.character) {
    const [message, status, code] = claimRefusals[claim.state] ?? claimRefusals.denied;
    return json({ error: message, code, retryable: claim.state === 'busy' }, status);
  }
  const postId = claim.id, characterId = claim.character;
  try {
    // A member's character: photos only from a portrait the AI made, never from an uploaded image.
    if (isLoungeCustomCharacterId(characterId)) {
      const response = await timed(`${context.base}/rest/v1/lounge_custom_characters?id=eq.${characterId}&select=*`, { headers: serviceHeaders(context) });
      const [row] = response.ok ? await response.json() as LoungeCustomCharacterRow[] : [];
      if (!row || row.portrait_source !== 'ai') throw new LoungePhotoError('이 캐릭터는 AI로 만든 대표 사진이 있어야 사진을 보낼 수 있어요.', 409, 'lounge_photo_no_ai_portrait');
      registerLoungeCustomCharacterRow(row, loungeCustomPortraitUrl(context.base, row.portrait_path));
    }
    const userHeaders = { apikey: anon, Authorization: authorization };
    // In this room the photo request is separate from the user's analysis conversation.
    const [messagesResponse, relationshipResponse] = characterId === loungeDogyeomId ? [] : await Promise.all([
      timed(`${context.base}/rest/v1/voice_lounge_messages?room_id=eq.${encodeURIComponent(roomId)}&order=id.desc&limit=12&select=kind,text`, { headers: userHeaders }),
      timed(`${context.base}/rest/v1/voice_lounge_relationships?user_id=eq.${encodeURIComponent(userId)}&character_id=eq.${encodeURIComponent(characterId)}&select=*`, { headers: serviceHeaders(context) }).catch(() => null),
    ]);
    const recent = messagesResponse?.ok ? (await messagesResponse.json() as Array<{ kind: string; text: string }>).reverse().map(message => ({ speaker: message.kind === 'host' ? '나' : '상대', text: message.text.slice(0, 300) })) : [];
    const config = getRelationshipConfig(characterId);
    const rows = relationshipResponse?.ok ? await relationshipResponse.json() as RelationshipRow[] : [];
    const stored = config ? applyDecay(relationshipFromRow(config, rows[0]), config, new Date()) : undefined;
    // From the open stage on, the photo is taken as at the closest stage, as the chat is told (relationshipAsTold).
    const record = config && stored ? relationshipAsTold(config, stored) : undefined;
    const stage = config && record ? config.stages.find(item => item.id === record.stage) ?? config.stages[0] : undefined;
    const scene = await writeScene(context, characterId, 'chat', {
      now: loungePhotoNow(), request: request || '지금 무엇을 하고 있는지 보여 주는 사진', recent,
      ...(config && stage ? { relationship: { stage: stage.label, hint: stage.hint, speech_level: speechLevel(config, stage.id) } } : {}),
    });
    const image = await makeImage(context, characterId, scene.scene, model);
    const path = `${userId}/${postId}.${image.ext}`;
    await upload(context, loungePhotoBuckets.private, path, image.bytes, image.type);
    const ready = { status: 'ready', image_path: path, scene: scene.scene, caption: scene.caption };
    const patch = (fields: Record<string, unknown>) => timed(`${context.base}/rest/v1/lounge_character_posts?id=eq.${postId}`, { method: 'PATCH', headers: serviceHeaders(context, { 'Content-Type': 'application/json', Prefer: 'return=representation' }), body: JSON.stringify(fields) });
    // Before migration 20261128 there is no image_model column; the photo is saved without it.
    let saved = await patch({ ...ready, image_model: model });
    if (!saved.ok) saved = await patch(ready);
    if (!saved.ok) throw new LoungePhotoError('사진을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502, 'lounge_photo_save');
    const [post] = await saved.json() as unknown[];
    console.info('[Lounge photo]', JSON.stringify({ character: characterId, source, model, left: claim.left }));
    return json({ post, left: claim.left });
  } catch (error) {
    // A failed photo is given back: the reservation goes, so it does not count.
    await timed(`${context.base}/rest/v1/lounge_character_posts?id=eq.${postId}&status=eq.pending`, { method: 'DELETE', headers: serviceHeaders(context) }).catch(() => {});
    throw error;
  }
}

/**
 * A background for the member's own one-to-one conversation, made from their description. A few a day; each is kept
 * under the member's folder and saved on the room (rooms.background), which the conversation then shows.
 */
async function searchSceneLibrary(context: Context, scene: string): Promise<SceneLibraryRow[]> {
  const searched = await timed(`${context.base}/rest/v1/rpc/search_lounge_scene_backgrounds`, { method: 'POST', headers: serviceHeaders(context, { 'Content-Type': 'application/json' }), body: JSON.stringify({ p_query: scene.slice(0, 200), p_limit: 40 }) }).catch(() => null);
  if (searched?.ok) return await searched.json() as SceneLibraryRow[];
  // Compatibility until the search migration is applied.
  const legacy = await timed(`${context.base}/rest/v1/lounge_scene_backgrounds?select=id,scene_key,name,tags,description,image_path,uses&order=uses.desc,created_at.desc&limit=400`, { headers: serviceHeaders(context) }).catch(() => null);
  return legacy?.ok ? await legacy.json() as SceneLibraryRow[] : [];
}

async function memberBackground(context: Context, userId: string, roomId: string, request: string, model: LoungeImageModel) {
  if (request.length < 4) return json({ error: '어떤 곳인지 조금만 더 적어 주세요.', code: 'lounge_background_short', retryable: false }, 400);
  const rooms = await timed(`${context.base}/rest/v1/voice_lounge_rooms?id=eq.${encodeURIComponent(roomId)}&host_id=eq.${userId}&capacity=eq.1&space_id=is.null&select=id`, { headers: serviceHeaders(context) });
  if (!rooms.ok || !(await rooms.json() as unknown[]).length) return json({ error: '내 1:1 대화에서만 배경을 바꿀 수 있어요.', code: 'lounge_background_denied', retryable: false }, 403);
  const sceneKey = await loungeBackgroundRequestKey(request);
  const exact = async () => {
    const response = await timed(`${context.base}/rest/v1/lounge_scene_backgrounds?scene_key=eq.${encodeURIComponent(sceneKey)}&select=id,description,image_path,name,tags&limit=1`, { headers: serviceHeaders(context) });
    if (!response.ok) throw new LoungePhotoError('공용 배경 저장소를 확인해 주세요.', 503, 'lounge_scene_library_unavailable');
    return (await response.json() as SceneLibraryRow[])[0];
  };
  const apply = async (row: SceneLibraryRow, left: number | undefined, reused: boolean) => {
    const background = { scene: row.id, image: row.image_path, prompt: row.description };
    const saved = await timed(`${context.base}/rest/v1/voice_lounge_rooms?id=eq.${encodeURIComponent(roomId)}&host_id=eq.${userId}`, { method: 'PATCH', headers: serviceHeaders(context, { 'Content-Type': 'application/json' }), body: JSON.stringify({ background }) });
    if (!saved.ok) throw new LoungePhotoError('배경을 대화에 저장하지 못했어요. 다시 선택해 주세요.', 502, 'lounge_background_save_failed');
    await timed(`${context.base}/rest/v1/rpc/bump_lounge_scene_use`, { method: 'POST', headers: serviceHeaders(context, { 'Content-Type': 'application/json' }), body: JSON.stringify({ p_id: row.id }) }).catch(() => undefined);
    return json({ ...background, ...(left === undefined ? {} : { left }), reused });
  };
  const existing = await exact();
  if (existing) return apply(existing, undefined, true);
  const candidates = shortlistSceneBackgrounds(await searchSceneLibrary(context, request), request, 30);
  const matched = await timed('https://api.openai.com/v1/responses', { method: 'POST', headers: { Authorization: `Bearer ${context.key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({
    model: 'gpt-6-luna', reasoning: { effort: 'low' }, max_output_tokens: 1200, store: false,
    instructions: `${loungeSceneMatchInstructions}\n직접 요청한 장소다. name은 짧은 한국어 장소명, slug는 영문 장소명, tags는 장소 종류·실내외·시간대·분위기 검색어 3~8개다. 이름·계정·주소·사용자 이야기·개인 정보는 모든 출력에서 빼고 누구나 재사용할 수 있는 장소만 남긴다.`,
    input: JSON.stringify({ scene: request, places: candidates.map(row => ({ id: row.id, description: sceneLibraryLine(row) })) }),
    text: { format: { type: 'json_schema', name: 'lounge_scene_match', strict: true, schema: loungeSceneMatchSchema } },
  }) }, 30_000);
  const matchBody = matched.ok ? await matched.json() as { output?: Array<{ content?: Array<{ type: string; text?: string }> }> } : null;
  let match: ReturnType<typeof readLoungeSceneMatch>;
  try { match = readLoungeSceneMatch(JSON.parse((matchBody?.output ?? []).flatMap(item => item.content ?? []).filter(part => part.type === 'output_text').map(part => part.text ?? '').join('')), candidates.map(row => row.id)); } catch { match = undefined; }
  if (!match) throw new LoungePhotoError('배경의 장소 정보를 정하지 못했어요. 다시 시도해 주세요.', 502, 'lounge_background_index_failed');
  if ('id' in match) return apply(candidates.find(row => row.id === match.id)!, undefined, true);
  const folder = `${userId}/backgrounds`;
  const listed = await timed(`${context.base}/storage/v1/object/list/${loungePhotoBuckets.private}`, { method: 'POST', headers: serviceHeaders(context, { 'Content-Type': 'application/json' }), body: JSON.stringify({ prefix: folder, limit: 100, sortBy: { column: 'created_at', order: 'desc' } }) });
  const kst = new Date(Date.now() + 9 * 3_600_000);
  const todayStart = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - 9 * 3_600_000).toISOString();
  const sharedToday = await timed(`${context.base}/rest/v1/lounge_scene_backgrounds?created_by=eq.${userId}&source=eq.member&created_at=gte.${encodeURIComponent(todayStart)}&select=id`, { headers: serviceHeaders(context) });
  if (!sharedToday.ok) throw new LoungePhotoError('공용 배경 저장소를 확인해 주세요.', 503, 'lounge_scene_library_unavailable');
  const used = (listed.ok ? (await listed.json() as Array<{ created_at?: string }>).filter(item => (item.created_at ?? '') >= todayStart).length : 0) + (await sharedToday.json() as unknown[]).length;
  if (used >= loungeBackgroundDaily) return json({ error: `오늘 만들 수 있는 배경 ${loungeBackgroundDaily}장을 모두 만들었어요. 기존 배경에서 골라 주세요.`, code: 'lounge_background_limit', retryable: false }, 429);
  const made = await gptBackground(context, match.place, model);
  const path = loungeSceneImagePath(match.slug, crypto.randomUUID(), made.ext);
  await upload(context, loungePhotoBuckets.public, path, made.bytes, made.type);
  // Saved on the room so it stays on every device; the member's browser keeps it too if this does not go through.
  const inserted = await timed(`${context.base}/rest/v1/lounge_scene_backgrounds?on_conflict=scene_key`, { method: 'POST', headers: serviceHeaders(context, { 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' }), body: JSON.stringify({ scene_key: sceneKey, description: match.place.slice(0,400), name: match.name, tags: match.tags, image_path: path, created_by: userId, source: 'member' }) });
  if (!inserted.ok) throw new LoungePhotoError('배경을 공용 저장소에 등록하지 못했어요.', 502, 'lounge_background_index_failed');
  const row = (await inserted.json() as SceneLibraryRow[])[0] ?? await exact();
  if (!row) throw new LoungePhotoError('배경을 공용 저장소에 등록하지 못했어요.', 502, 'lounge_background_index_failed');
  return apply(row, loungeBackgroundDaily - used - 1, false);
}

/** A background from GPT, at the chosen quality. */
async function gptBackground(context: Context, request: string, model: LoungeImageModel): Promise<MadeImage> {
  const response = await timed('https://api.openai.com/v1/images/generations', { method: 'POST', headers: { Authorization: 'Bearer ' + context.key, 'Content-Type': 'application/json' }, body: JSON.stringify({
    model: loungePhotoModel, prompt: loungeBackgroundImagePrompt(request), size: loungeBackgroundSize, quality: gptQuality(model), output_format: 'webp', output_compression: 82, n: 1,
  }) }, 150_000);
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: { code?: string; message?: string } } | null;
    console.warn('[Lounge background] image failed', JSON.stringify({ status: response.status, code: payload?.error?.code }));
    if (payload?.error?.code === 'moderation_blocked' || /safety|moderation/i.test(payload?.error?.message ?? '')) throw new LoungePhotoError('이 장소는 배경으로 만들 수 없어요. 다른 장소로 적어 주세요.', 422, 'lounge_background_blocked');
    if (response.status === 429) throw new LoungePhotoError('요청이 잠시 몰렸어요. 조금 뒤 다시 시도해 주세요.', 429, 'lounge_background_rate_limit');
    throw new LoungePhotoError('배경을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502, 'lounge_background_failed');
  }
  const b64 = ((await response.json()) as { data?: Array<{ b64_json?: string }> }).data?.[0]?.b64_json;
  if (!b64) throw new LoungePhotoError('배경을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.', 502, 'lounge_background_empty');
  return webp(Uint8Array.from(atob(b64), character => character.charCodeAt(0)));
}

/**
 * The background for where the member's one-to-one conversation is now: a story's current episode (rewritten to what
 * the two settled, when it was), else the scene the chat's summary keeps, else the story's first place. A story episode
 * that already has a shared scene gets it at once; otherwise the model picks a place or a shared scene that fits, or a
 * new one is made and shared. Saved on the room as chosen for the scene (`auto`), with the episode it is for.
 * `automatic` (2026-11-07) is the page asking because the place of the conversation changed (a restaurant, a hotel room, a
 * kitchen): only the scene the summary keeps counts, a background the member chose is left alone, one that already fits
 * is not written again, and nothing is made (LOUNGE_AUTO_SCENE=make allows it, =off stops the whole thing): without a
 * place or a shared scene that fits, the background stays as it is.
 */
/**
 * The member's switch for the automatic follow of the scene, per chat (2026-11-09). Off keeps the background as it is and
 * stops every automatic change (auto_off in the room's background). On hands the background back to the follow: a background the
 * member chose becomes an automatic one, and what was decided is forgotten, so the stated place is looked at again.
 */
async function setSceneAuto(context: Context, userId: string, roomId: string, enabled: boolean) {
  const rooms = await timed(`${context.base}/rest/v1/voice_lounge_rooms?id=eq.${encodeURIComponent(roomId)}&host_id=eq.${userId}&capacity=eq.1&space_id=is.null&select=background`, { headers: serviceHeaders(context) });
  const [room] = rooms.ok ? await rooms.json() as Array<{ background?: Record<string, unknown> | null }> : [];
  if (!room) return json({ error: '내 1:1 대화에서만 바꿀 수 있어요.', code: 'lounge_background_denied', retryable: false }, 403);
  const current = room.background && typeof room.background === 'object' ? room.background : null;
  let next: Record<string, unknown> | null;
  if (enabled) {
    const kept = { ...(current ?? {}) };
    delete kept.auto_off; delete kept.follow; delete kept.auto; delete kept.picked_at;
    next = Object.keys(kept).length ? { ...kept, auto: true } : null;
  } else {
    next = current && current.auto !== true ? { ...current, auto_off: true } : { ...(current ?? {}), auto: true, auto_off: true };
  }
  const saved = await timed(`${context.base}/rest/v1/voice_lounge_rooms?id=eq.${encodeURIComponent(roomId)}&host_id=eq.${userId}`, { method: 'PATCH', headers: serviceHeaders(context, { 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify({ background: next }) });
  if (!saved?.ok) return json({ error: '설정을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.', code: 'lounge_scene_auto_failed', retryable: true }, 502);
  return json({ background: next, autoFollow: enabled });
}

async function sceneBackground(context: Context, userId: string, roomId: string, automatic = false) {
  const rooms = await timed(`${context.base}/rest/v1/voice_lounge_rooms?id=eq.${encodeURIComponent(roomId)}&host_id=eq.${userId}&capacity=eq.1&space_id=is.null&select=scenario,story_state,memory,background,host_persona`, { headers: serviceHeaders(context) });
  const [room] = rooms.ok ? await rooms.json() as Array<{ scenario: unknown; story_state: unknown; memory: unknown; background?: Record<string, unknown> | null; host_persona?: string }> : [];
  if (!room) return json({ error: '내 1:1 대화에서만 배경을 바꿀 수 있어요.', code: 'lounge_background_denied', retryable: false }, 403);
  const autoMode = process.env.LOUNGE_AUTO_SCENE === 'off' ? 'off' : process.env.LOUNGE_AUTO_SCENE === 'make' ? 'make' : 'reuse';
  // The member can turn the automatic follow off for this chat (auto_off, set by the scene_auto action): then no automatic ask changes anything.
  // A background the member chose holds, and follows an explicit move after the pick (picked_at, stamped by the database): one
  // chosen before the stamp existed is not touched.
  const hand = room.background && room.background.auto !== true ? room.background : null;
  const pickedAt = typeof hand?.picked_at === 'number' ? hand.picked_at : undefined;
  if (automatic && (autoMode === 'off' || room.background?.auto_off === true || (hand && pickedAt === undefined))) return json({ background: null });
  const scenario = normalizeLoungeRoomScenario(room.scenario);
  const episodes = loungeStoryEpisodesOn ? scenario?.episodes ?? [] : [];
  const state = episodes.length ? normalizeLoungeStoryState(room.story_state, episodes) : undefined;
  const episode = state ? loungeStoryEpisodeAt(episodes, state) : undefined;
  // An automatic ask (the page after a reply, or on opening) follows the v4 engine's scene (loungeSceneFollow.ts): at the start
  // the stated place, at once on an explicit move, otherwise only when the scene has settled somewhere else for a while.
  let followNote: { key: string; at: number; place: string } | undefined;
  const roomPlace = room.host_persona === loungeDogyeomId ? '서울 서촌의 조용한 상담실' : loungeSceneFromMemory(room.memory) || scenario?.place;
  let scene = automatic ? undefined : episode?.scene || roomPlace;
  if (automatic) {
    const stateRows = room.host_persona ? await timed(`${context.base}/rest/v1/voice_lounge_companion_state?user_id=eq.${userId}&character_id=eq.${encodeURIComponent(room.host_persona)}&room_id=eq.${encodeURIComponent(roomId)}&select=state`, { headers: serviceHeaders(context) }) : undefined;
    const [stateRow] = stateRows?.ok ? await stateRows.json() as Array<{ state: unknown }> : [];
    const engine = readEngineScene(stateRow?.state);
    const now = Date.now();
    const decision = decideSceneFollow({ scene: engine.scene, memoryLine: roomPlace, sceneTurns: engine.scene ? engine.sceneTurns : 99, change: engine.change, follow: readSceneFollow(room.background?.follow), story: Boolean(scenario), storyPlace: scenario?.place, manual: Boolean(hand), pickedAt, now });
    if (decision.action === 'keep') return json({ background: null });
    followNote = { key: decision.key, at: now, place: decision.place };
    scene = sceneForMatch(engine.scene, decision.place);
    console.info('[Lounge scene]', JSON.stringify({ follow: decision.reason, place: decision.place }));
  }
  if (!scene) return json({ background: null });
  const key = scenario && episode ? loungeSceneKey(scenario.id, episode.number, state?.adapted ? episode.scene : undefined) : undefined;
  // The follow is slow (the model, sometimes a picture), and the member can pick a background by hand meanwhile. What it writes is
  // therefore written over what the room has at that moment, not over what it read when it began (2026-11-20, by the owner: a
  // background picked by hand went back to the first one). `held` is undefined when the room cannot be read: nothing is written.
  const heldBackground = async (): Promise<{ background: Record<string, unknown> | null } | undefined> => {
    if (!automatic) return { background: room.background ?? null };
    const response = await timed(`${context.base}/rest/v1/voice_lounge_rooms?id=eq.${encodeURIComponent(roomId)}&host_id=eq.${userId}&select=background`, { headers: serviceHeaders(context) }).catch(() => null);
    const [now] = response?.ok ? await response.json().catch(() => []) as Array<{ background?: Record<string, unknown> | null }> : [];
    if (!now) return undefined;
    const background = now.background && typeof now.background === 'object' ? now.background : null;
    // Still the member's switch as it was, and not picked again meanwhile.
    if (background && (background.auto_off === true || (background.auto !== true && typeof background.picked_at !== 'number'))) return undefined;
    return (typeof background?.picked_at === 'number' ? background.picked_at : undefined) === pickedAt ? { background } : undefined;
  };
  const saveOnRoom = async (background: Record<string, unknown>) => {
    const held = await heldBackground();
    if (!held) return json({ background: null });
    // A one-off "fit it to the scene" while the follow is off keeps it off.
    const value = { ...background, auto: true, ...(held.background?.auto_off === true ? { auto_off: true } : {}), ...(episode ? { episode: episode.number } : {}), ...(followNote ? { follow: followNote } : {}) };
    const saved = await timed(`${context.base}/rest/v1/voice_lounge_rooms?id=eq.${encodeURIComponent(roomId)}&host_id=eq.${userId}`, { method: 'PATCH', headers: serviceHeaders(context, { 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify({ background: value }) }).catch(() => null);
    console.info('[Lounge scene]', JSON.stringify({ key, chosen: background.theme ?? (background.scene ? 'shared' : 'blank'), saved: Boolean(saved?.ok) }));
    return json({ background: value });
  };
  // The background stays as it is, but what it was decided for is kept, so the same scene is not asked about again.
  const recordFollow = async () => {
    if (!followNote) return;
    const held = await heldBackground();
    if (!held) return;
    const kept = held.background ?? {};
    await timed(`${context.base}/rest/v1/voice_lounge_rooms?id=eq.${encodeURIComponent(roomId)}&host_id=eq.${userId}`, { method: 'PATCH', headers: serviceHeaders(context, { 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify({ background: { ...kept, auto: true, follow: followNote } }) }).catch(() => undefined);
  };
  const unchanged = async () => { await recordFollow(); return json({ background: null }); };
  type SceneRow = SceneLibraryRow & { scene_key: string | null };
  // A background taken from the library counts as one more use (so the most used come first); the member sees its name and
  // description, and the name and tags (migration 20261216) are for finding it.
  const sharedScene = async (row: SceneLibraryRow) => {
    await timed(`${context.base}/rest/v1/rpc/bump_lounge_scene_use`, { method: 'POST', headers: serviceHeaders(context, { 'Content-Type': 'application/json' }), body: JSON.stringify({ p_id: row.id }) }).catch(() => undefined);
    return saveOnRoom({ scene: row.id, image: row.image_path, prompt: row.name ? `${row.name} — ${row.description}`.slice(0, 300) : row.description });
  };
  // The library is read with its names and tags once the migration is in; before it, without them.
  const library = async (filter: string, order: string, limit: number): Promise<SceneRow[]> => {
    for (const columns of ['id,scene_key,description,image_path,uses,name,tags', 'id,scene_key,description,image_path,uses']) {
      const response = await timed(`${context.base}/rest/v1/lounge_scene_backgrounds?select=${columns}${filter}${order ? `&order=${order}` : ''}&limit=${limit}`, { headers: serviceHeaders(context) });
      if (response.ok) return await response.json() as SceneRow[];
    }
    return [];
  };
  if (key) {
    const [row] = await library(`&scene_key=eq.${encodeURIComponent(key)}`, '', 1);
    if (row) return sharedScene(row);
  }
  // The places, and the scenes of the library that share the most with this one (the library is narrowed here, in code, since it
  // grows past what a prompt holds), for the model to choose from.
  const everything = await searchSceneLibrary(context, scene);
  const shared = shortlistSceneBackgrounds(everything, scene, 30);
  const places = [...loungeThemes.map(theme => ({ id: theme.id, description: `${theme.name}: ${theme.subtitle}` })), ...shared.map(row => ({ id: row.id, description: sceneLibraryLine(row) }))];
  let match: ReturnType<typeof readLoungeSceneMatch>;
  try {
    const response = await timed('https://api.openai.com/v1/responses', { method: 'POST', headers: { Authorization: `Bearer ${context.key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({
      model: 'gpt-6-luna', reasoning: { effort: 'low' }, max_output_tokens: 1200, store: false, prompt_cache_key: 'lounge-scene-match',
      instructions: loungeSceneMatchInstructions, input: JSON.stringify({ scene, places }),
      text: { format: { type: 'json_schema', name: 'lounge_scene_match', strict: true, schema: loungeSceneMatchSchema } },
    }) }, 30_000);
    const result = await response.json() as { output?: Array<{ content?: Array<{ type: string; text?: string }> }> };
    match = readLoungeSceneMatch(JSON.parse((result.output ?? []).flatMap(item => item.content ?? []).filter(part => part.type === 'output_text').map(part => part.text ?? '').join('')), places.map(place => place.id));
  } catch { match = undefined; }
  if (match && 'id' in match) {
    const chosen = match.id;
    const theme = loungeThemes.find(item => item.id === chosen);
    // An automatic ask that finds the background already there changes nothing.
    if (theme && automatic && room.background?.theme === theme.id) return unchanged();
    if (theme) return saveOnRoom({ theme: theme.id });
    const row = shared.find(item => item.id === chosen);
    if (row && automatic && room.background?.scene === row.id) return unchanged();
    if (row) return sharedScene(row);
  }
  if (automatic && !match) return json({ background: null });
  const place = match && 'place' in match ? match.place : scene;
  const fresh = match && 'place' in match ? match : { place, name: cleanSceneName(undefined, place), slug: 'place', tags: [] as string[] };
  // A new scene, within the member's allowance for the day. An automatic one is made only while the library is still small (the
  // owner's rule: until enough backgrounds are saved), within a limit for everyone together, and never blanks the room: past a
  // limit, or when it fails, the background stays as it is.
  const kst = new Date(Date.now() + 9 * 3_600_000);
  const todayStart = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - 9 * 3_600_000).toISOString();
  if (automatic && autoMode !== 'make') {
    const target = Number(process.env.LOUNGE_SCENE_LIBRARY_TARGET) || loungeSceneLibraryTarget, dailyTotal = Number(process.env.LOUNGE_SCENE_DAILY_TOTAL) || loungeSceneDailyTotal;
    const counted = await timed(`${context.base}/rest/v1/lounge_scene_backgrounds?select=id`, { headers: serviceHeaders(context, { Prefer: 'count=exact', Range: '0-0' }) });
    const total = Number((counted.headers.get('content-range') || '').split('/')[1]);
    if (!counted.ok || !Number.isFinite(total) || total >= target) return unchanged();
    const today = await timed(`${context.base}/rest/v1/lounge_scene_backgrounds?created_at=gte.${encodeURIComponent(todayStart)}&select=id`, { headers: serviceHeaders(context, { Prefer: 'count=exact', Range: '0-0' }) });
    if (!today.ok || Number((today.headers.get('content-range') || '').split('/')[1]) >= dailyTotal) return unchanged();
  }
  // The member's own allowance for the day, after the cheaper checks above.
  const made = await timed(`${context.base}/rest/v1/lounge_scene_backgrounds?created_by=eq.${userId}&created_at=gte.${encodeURIComponent(todayStart)}&select=id`, { headers: serviceHeaders(context) });
  if (!made.ok || (await made.json() as unknown[]).length >= loungeSceneDaily) return automatic ? unchanged() : saveOnRoom({ blank: true });
  // The page asks twice per reply: the decision is kept before the picture is made, so the second ask does not make another one.
  if (automatic && followNote) await recordFollow();
  try {
    const image = await gptBackground(context, place, 'gpt');
    const path = loungeSceneImagePath(fresh.slug, crypto.randomUUID(), image.ext);
    await upload(context, loungePhotoBuckets.public, path, image.bytes, image.type);
    const sceneKey = key ?? (automatic && followNote ? `auto:${followNote.key}`.slice(0, 120) : undefined);
    const insertScene = (withNames: boolean) => timed(`${context.base}/rest/v1/lounge_scene_backgrounds?on_conflict=scene_key`, { method: 'POST', headers: serviceHeaders(context, { 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' }), body: JSON.stringify({ scene_key: sceneKey, description: place.slice(0, 400), image_path: path, created_by: userId, ...(withNames ? { name: fresh.name, tags: fresh.tags } : {}) }) });
    let inserted = await insertScene(true);
    if (!inserted.ok && inserted.status === 400) inserted = await insertScene(false);
    const [row] = inserted.ok ? await inserted.json() as SceneRow[] : [];
    if (row) return sharedScene({ ...row, name: row.name ?? fresh.name, tags: row.tags ?? fresh.tags });
    // Another conversation made this scene at the same time: that one is used.
    if (sceneKey) {
      const [other] = await library(`&scene_key=eq.${encodeURIComponent(sceneKey)}`, '', 1);
      if (other) return sharedScene(other);
    }
    console.warn('[Lounge scene] not shared', inserted.status);
  } catch (error) {
    console.warn('[Lounge scene] not made', error instanceof LoungePhotoError ? error.code : error instanceof Error ? error.name : 'error');
  }
  return automatic ? unchanged() : saveOnRoom({ blank: true });
}

/** Once a day, one post from each character's own day to their public gallery. */
async function dailyPosts(context: Context) {
  const settings = await timed(`${context.base}/rest/v1/lounge_image_settings?id=eq.1&select=enabled`, { headers: serviceHeaders(context) });
  if (!settings.ok || !(await settings.json() as Array<{ enabled: boolean }>)[0]?.enabled || process.env.LOUNGE_DAILY_POSTS === 'off') return { posted: 0, skipped: 'disabled' };
  const kst = new Date(Date.now() + 9 * 3_600_000);
  const todayStart = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - 9 * 3_600_000).toISOString();
  const done = await timed(`${context.base}/rest/v1/lounge_character_posts?source=eq.daily&created_at=gte.${encodeURIComponent(todayStart)}&select=character_id`, { headers: serviceHeaders(context) });
  const posted = new Set(done.ok ? (await done.json() as Array<{ character_id: string }>).map(row => row.character_id) : []);
  const waiting = loungeCharacters.filter(character => character.id !== loungeDogyeomId && !posted.has(character.id));
  const results = await Promise.allSettled(waiting.map(async character => {
    const previous = await timed(`${context.base}/rest/v1/lounge_character_posts?character_id=eq.${character.id}&visibility=eq.public&order=created_at.desc&limit=5&select=scene`, { headers: serviceHeaders(context) });
    const scene = await writeScene(context, character.id, 'daily', { now: loungePhotoNow(), previous: previous.ok ? (await previous.json() as Array<{ scene: string }>).map(row => row.scene) : [] });
    const id = crypto.randomUUID(), image = await makeImage(context, character.id, scene.scene), path = `${character.id}/${id}.${image.ext}`;
    await upload(context, loungePhotoBuckets.public, path, image.bytes, image.type);
    const saved = await timed(`${context.base}/rest/v1/lounge_character_posts`, { method: 'POST', headers: serviceHeaders(context, { 'Content-Type': 'application/json' }), body: JSON.stringify({ id, character_id: character.id, visibility: 'public', source: 'daily', status: 'ready', scene: scene.scene, caption: scene.caption, image_path: path }) });
    if (!saved.ok) throw new Error(`save ${saved.status}`);
    return character.id;
  }));
  const failed = results.flatMap((result, index) => result.status === 'rejected' ? [{ character: waiting[index].id, error: result.reason instanceof Error ? result.reason.message.slice(0, 80) : 'error' }] : []);
  console.info('[Lounge photo] daily', JSON.stringify({ posted: results.length - failed.length, failed }));
  return { posted: results.length - failed.length, failed };
}

async function handle(req: Request) {
  const base = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
  const anon = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY, key = process.env.OPENAI_API_KEY;
  if (!base || !anon || !service || !key) return json({ error: '사진 기능 서버 설정을 확인해 주세요.', code: 'lounge_photo_not_configured', retryable: false }, 503);
  // Reference photos are the site's own files; LOUNGE_ASSET_ORIGIN can point at another copy of them.
  const context: Context = { base, service, key, origin: (process.env.LOUNGE_ASSET_ORIGIN || new URL(req.url).origin).replace(/\/$/, '') };
  try {
    if (req.method === 'GET') {
      const secret = process.env.CRON_SECRET;
      if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return json({ error: '허용되지 않은 요청이에요.' }, 401);
      return json(await dailyPosts(context));
    }
    if (req.method !== 'POST') return json({ error: 'POST 요청만 허용됩니다.' }, 405);
    const origin = req.headers.get('origin');
    if (origin && origin !== new URL(req.url).origin && !(process.env.APP_ORIGIN || '').split(',').map(value => value.trim()).includes(origin)) return json({ error: '허용되지 않은 요청 출처입니다.' }, 403);
    const authorization = req.headers.get('authorization');
    if (!authorization?.startsWith('Bearer ')) return json({ error: '로그인이 필요합니다.' }, 401);
    const raw = await req.text();
    if (raw.length > 3000) return json({ error: '요청이 너무 큽니다.' }, 413);
    let body: { action?: string; roomId?: string; source?: string; request?: unknown; imageModel?: unknown; auto?: unknown; enabled?: unknown; postId?: unknown };
    try { body = JSON.parse(raw); } catch { return json({ error: '올바르지 않은 요청이에요.' }, 400); }
    if (body.action === 'delete-photo') {
      const postId = typeof body.postId === 'string' ? body.postId : '';
      if (!/^[0-9a-f-]{36}$/.test(postId)) return json({ error: '올바르지 않은 사진 요청이에요.' }, 400);
      const login = await timed(`${base}/auth/v1/user`, { headers: { apikey: anon, Authorization: authorization } });
      if (!login.ok) return json({ error: '로그인 세션이 만료됐어요.' }, 401);
      return await deletePhoto(context, (await login.json() as { id: string }).id, postId);
    }
    const roomId = body.roomId;
    const background = body.action === 'background' || body.action === 'scene' || body.action === 'scene_auto';
    if ((body.action !== 'photo' && !background) || typeof roomId !== 'string' || !/^lounge-[a-f0-9-]{36}$/.test(roomId) || (!background && !['request', 'character'].includes(body.source ?? ''))) return json({ error: '올바르지 않은 사진 요청이에요.' }, 400);
    const auth = await timed(`${base}/auth/v1/user`, { headers: { apikey: anon, Authorization: authorization } });
    if (!auth.ok) return json({ error: '로그인 세션이 만료됐어요.' }, 401);
    const user = await auth.json() as { id: string; email?: string; is_anonymous?: boolean };
    // Photos are kept per member, so a guest without an account cannot receive them.
    if (user.is_anonymous) return json({ error: background ? '배경 만들기는 로그인한 회원만 쓸 수 있어요.' : '사진은 로그인한 회원만 받을 수 있어요.', code: 'lounge_photo_member_only', retryable: false }, 403);
    const request = typeof body.request === 'string' ? body.request.replace(/\s+/g, ' ').trim().slice(0, background ? 300 : 500) : '';
    const model: LoungeImageModel = 'gpt';
    if (body.action === 'scene') return await sceneBackground(context, user.id, roomId, body.auto === true);
    if (body.action === 'scene_auto') return await setSceneAuto(context, user.id, roomId, body.enabled !== false);
    if (background) return await memberBackground(context, user.id, roomId, request, model);
    // A photo the character sends first is for Plus and Pro: for anyone else the page's ask is quietly dropped.
    const plan = await photoPlan(context, user);
    if (body.source === 'character' && (!plan || plan === 'unknown')) return json({ skipped: true });
    return await memberPhoto(context, authorization, anon, user.id, roomId, body.source as 'request' | 'character', request, model, plan);
  } catch (error) {
    if (error instanceof LoungePhotoError) return json({ error: error.message, code: error.code, retryable: error.status >= 500 || error.status === 429 }, error.status);
    console.error('[Lounge photo] failed', error instanceof Error ? `${error.name}: ${error.message.slice(0, 120)}` : 'error');
    return json({ error: '사진을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.', code: 'lounge_photo_failed', retryable: true }, 502);
  }
}

function handler(req: Request): Promise<Response>;
function handler(req: NodeRequest, res: NodeResponse): Promise<void>;
async function handler(req: Request | NodeRequest, res?: NodeResponse): Promise<Response | void> {
  const headers = new Headers();
  if (!(req instanceof Request)) for (const [name, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) value.forEach(item => headers.append(name, item)); else if (value !== undefined) headers.set(name, value);
  }
  const response = await handle(req instanceof Request ? req : new Request(`https://${headers.get('host') || 'localhost'}${req.url || '/api/lounge-images'}`, {
    method: req.method || 'GET', headers, ...((req.method || 'GET') !== 'GET' && (req.method || 'GET') !== 'HEAD' ? { body: typeof req.body === 'string' ? req.body : JSON.stringify(req.body) } : {}),
  }));
  if (!res) return response;
  res.statusCode = response.status; response.headers.forEach((value, name) => res.setHeader(name, value)); res.end(new Uint8Array(await response.arrayBuffer()));
}
export default handler;
