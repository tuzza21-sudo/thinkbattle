import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, BookOpen, Camera, Check, LoaderCircle, MessageCircle, Play, Send, Sparkles, Upload, Wand2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { AppUser } from '../types';
import {
  LoungeCharacterError, chooseLoungeCharacterPortrait, draftLoungeCharacter, getLoungeCharacterPortraitUsage, makeLoungeCharacterPortrait, saveLoungeCharacter,
  setLoungeCustomStatus, startLoungeCustomChat, uploadLoungeCharacterPortrait, writeLoungeCharacterPrologue,
} from '../lib/loungeApi';
import {
  loungeCustomLimit, loungeCustomRules, loungeCustomThemes, loungeListedVoicePresets, loungeVoicePresetSample, loungeVoicePresets, normalizeLoungeCustomSheet,
  type LoungeCustomCharacterRow, type LoungeCustomGender, type LoungeCustomPortraitUsage, type LoungeCustomSheet,
} from '../lib/loungeCustomCharacters';
import { loadLoungeCustomCharacter, loungeCustomPortrait, registerLoungeCustomRow } from '../lib/loungeCustomClient';
import { koreanWith } from '../lib/loungeCharacters';
import { relationshipTemplateIds, relationshipTemplates, type RelationshipTemplateId } from '../lib/relationship/templates';
import './LoungeCharacter.css';

const errorText = (error: unknown) => error instanceof Error ? error.message : '잠시 연결이 어려워요. 다시 시도해 주세요.';
const emptySheet: LoungeCustomSheet = { name: '', age: 28, gender: 'female', job: '', concept: '', intro: '', personality: '', tastes: '', tagline: '', look: '', greeting: '', prologue: '', userRole: '', storyRelationship: '', portraitPrompt: '' };
const resetDate = (iso: string) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' }).format(new Date(iso));
const statusLabels: Record<LoungeCustomCharacterRow['status'], string> = { private: '나만 대화', pending: '공개 검수 중', public: '공개됨', rejected: '공개 반려' };

/** An image the member picked, made smaller (longest side 1024 px) before it is sent. */
async function smallerImage(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.88);
}

function Field({ label, hint, problem, children }: { label: string; hint?: string; problem?: string; children: ReactNode }) {
  return <label className={`lounge-creator-field ${problem ? 'has-problem' : ''}`}>
    <span>{label}{hint && <small>{hint}</small>}</span>{children}{problem && <em role="alert">{problem}</em>}
  </label>;
}

/**
 * Making a character: a few lines, the AI drafts the rest, the member edits it, then a portrait. The sheet must meet
 * the same standard as the house characters (the rules in loungeCustomCharacters.ts and an AI review on save).
 */
export function LoungeCharacterCreator({ user, editId, onLoginRequest }: { user: AppUser | null; editId?: string; onLoginRequest: () => void }) {
  const navigate = useNavigate();
  const [sheet, setSheet] = useState<LoungeCustomSheet>(emptySheet);
  const [template, setTemplate] = useState<RelationshipTemplateId>('warm');
  const [flirtation, setFlirtation] = useState(true);
  const [voice, setVoice] = useState<string>(loungeVoicePresets[0].id);
  // The sample being played, so choosing another stops it.
  const sample = useRef<HTMLAudioElement | null>(null);
  const listen = (id: string) => { sample.current?.pause(); sample.current = new Audio(loungeVoicePresetSample(id)); void sample.current.play().catch(() => {}); };
  useEffect(() => () => { sample.current?.pause(); }, []);
  const [theme, setTheme] = useState<string>(loungeCustomThemes[0].id);
  const [drafted, setDrafted] = useState(false);
  const [row, setRow] = useState<LoungeCustomCharacterRow | null>(null);
  const [consent, setConsent] = useState(false);
  // Asked for at the start: the character is private until the administrator has looked at it and made it public.
  const [wantPublic, setWantPublic] = useState(false);
  const [busy, setBusy] = useState<'draft' | 'prologue' | 'save' | 'upload' | 'generate' | 'choose' | 'chat' | 'submit' | null>(null);
  // This month's AI portraits: null while it loads, 'off' when the server cannot make them now. The latest drawn draft waits to be chosen.
  const [portraitUsage, setPortraitUsage] = useState<LoungeCustomPortraitUsage | 'off' | null>(null);
  const [aiDraft, setAiDraft] = useState<{ path: string; url: string } | null>(null);
  const [problems, setProblems] = useState<Array<{ field: string; message: string }>>([]);
  const [notice, setNotice] = useState<{ kind: 'error' | 'done'; text: string } | null>(null);
  /** Just saved or just given a portrait: the way into the conversation shows right there (2026-12-02, a beta tester's note). */
  const [justSaved, setJustSaved] = useState<'save' | 'upload' | null>(null);
  const portraitStep = useRef<HTMLElement>(null);
  const [loading, setLoading] = useState(Boolean(editId));

  useEffect(() => {
    if (!editId) return;
    let cancelled = false;
    loadLoungeCustomCharacter(editId).then(found => {
      if (cancelled) return;
      if (!found || found.owner_id !== user?.id) { setNotice({ kind: 'error', text: '내가 만든 캐릭터만 고칠 수 있어요.' }); setLoading(false); return; }
      setRow(found); setSheet(normalizeLoungeCustomSheet(found.sheet)); setTemplate(found.template); setFlirtation(found.flirtation); setVoice(found.voice); setTheme(found.theme); setDrafted(true); setLoading(false);
    }).catch(err => { if (!cancelled) { setNotice({ kind: 'error', text: errorText(err) }); setLoading(false); } });
    return () => { cancelled = true; };
  }, [editId, user?.id]);

  const noticeBox = useRef<HTMLParagraphElement>(null);
  useEffect(() => { noticeBox.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [notice]);
  const rowId = row?.id;
  const memberId = user?.id;
  useEffect(() => {
    if (!rowId || !memberId) return;
    let cancelled = false;
    getLoungeCharacterPortraitUsage().then(usage => { if (!cancelled) setPortraitUsage(usage.enabled ? usage : 'off'); }).catch(() => { if (!cancelled) setPortraitUsage('off'); });
    return () => { cancelled = true; };
  }, [rowId, memberId]);

  if (!user || user.isAnonymous) return <main className="lounge-join-gate"><Sparkles size={40} /><h1>나만의 캐릭터 만들기</h1><p>캐릭터는 회원만 만들 수 있어요.</p><button type="button" className="lounge-primary" onClick={onLoginRequest}>로그인하기</button></main>;
  if (loading) return <main className="lounge-join-gate"><LoaderCircle size={32} className="lounge-spin" /><h1>캐릭터를 불러오는 중…</h1></main>;

  const problemFor = (field: string) => problems.find(problem => problem.field === field || problem.field.startsWith(`${field}.`))?.message;
  const set = <K extends keyof LoungeCustomSheet>(key: K, value: LoungeCustomSheet[K]) => setSheet(previous => ({ ...previous, [key]: value }));
  const run = async (kind: NonNullable<typeof busy>, task: () => Promise<void>) => {
    setBusy(kind); setNotice(null); setProblems([]);
    try { await task(); }
    catch (err) { setNotice({ kind: 'error', text: errorText(err) }); if (err instanceof LoungeCharacterError) setProblems(err.problems); }
    finally { setBusy(null); }
  };
  const draft = () => run('draft', async () => {
    const result = await draftLoungeCharacter({ name: sheet.name, age: sheet.age, gender: sheet.gender, job: sheet.job, concept: sheet.concept });
    setSheet(result.sheet); setDrafted(true);
    setNotice({ kind: 'done', text: 'AI가 소개, 성격, 취향을 썼어요. 내 캐릭터답게 고친 뒤 저장해 주세요.' });
  });
  const writePrologue = () => run('prologue', async () => {
    const story = await writeLoungeCharacterPrologue(sheet);
    setSheet(previous => ({ ...previous, ...story }));
    setNotice({ kind: 'done', text: 'AI가 시작 프롤로그를 썼어요. 마음에 들게 고친 뒤 저장해 주세요.' });
  });
  const changeGender = (gender: LoungeCustomGender) => {
    set('gender', gender);
    if (gender !== 'other' && !loungeListedVoicePresets(gender).some(preset => preset.id === voice)) setVoice(loungeListedVoicePresets(gender)[0].id);
  };
  // The request to make the character public goes in once it has a portrait (the database asks for one).
  const requestPublic = async (character: LoungeCustomCharacterRow) => {
    if (!wantPublic || !character.portrait_path || !['private', 'rejected'].includes(character.status)) return character;
    const status = await setLoungeCustomStatus(character.id, 'submit');
    return { ...character, status: status as LoungeCustomCharacterRow['status'] };
  };
  const save = () => run('save', async () => {
    const saved = await saveLoungeCharacter({ ...(row ? { id: row.id } : {}), sheet, template, flirtation, voice, theme });
    const character = await requestPublic(saved.character);
    setSheet(normalizeLoungeCustomSheet(character.sheet)); setAiDraft(null);
    setRow(character); registerLoungeCustomRow(character); setJustSaved('save');
    setNotice({ kind: 'done', text: character.status === 'pending' ? (saved.character.status === 'pending' ? '저장했어요. 공개 중이던 캐릭터라 바뀐 내용은 다시 검수를 거쳐요.' : '저장하고 공개를 신청했어요. 관리자가 확인한 뒤 공개돼요.') : wantPublic && !character.portrait_path ? '저장했어요. 대표 사진을 올리면 공개 신청이 들어가요.' : '저장했어요. 이제 대표 사진을 올려 주세요.' });
  });
  const upload = (file: File) => run('upload', async () => {
    if (!row) return;
    const result = await uploadLoungeCharacterPortrait(row.id, await smallerImage(file));
    const character = await requestPublic(result.character);
    setRow(character); registerLoungeCustomRow(character); setJustSaved('upload'); setAiDraft(null);
    setNotice({ kind: 'done', text: character.status === 'pending' ? '대표 사진으로 정하고 공개를 신청했어요. 관리자가 확인한 뒤 공개돼요.' : '대표 사진으로 정했어요. 올린 사진으로는 대화 중 사진을 만들지 않아요.' });
  });
  const generate = () => run('generate', async () => {
    if (!row) return;
    const result = await makeLoungeCharacterPortrait(row.id);
    setAiDraft({ path: result.path, url: result.url }); setPortraitUsage(result.usage);
    setNotice({ kind: 'done', text: result.usage.left > 0 ? `이미지를 만들었어요. 마음에 들면 대표 사진으로 정해 주세요. 이번 달 ${result.usage.left}번 더 만들 수 있어요.` : '이미지를 만들었어요. 마음에 들면 대표 사진으로 정해 주세요. 이번 달 AI 생성 횟수를 모두 썼어요.' });
  }).then(() => getLoungeCharacterPortraitUsage().then(setPortraitUsage, () => {}));
  const chooseAiDraft = () => run('choose', async () => {
    if (!row || !aiDraft) return;
    const result = await chooseLoungeCharacterPortrait(row.id, aiDraft.path);
    const character = await requestPublic(result.character);
    setRow(character); registerLoungeCustomRow(character); setJustSaved('upload'); setAiDraft(null);
    setNotice({ kind: 'done', text: character.status === 'pending' ? 'AI 이미지를 대표 사진으로 정하고 공개를 신청했어요. 관리자가 확인한 뒤 공개돼요.' : 'AI 이미지를 대표 사진으로 정했어요.' });
  });
  const startChat = () => run('chat', async () => { if (row) navigate(`/lounge/${await startLoungeCustomChat(row.id, user.nickname)}`); });
  const submit = () => run('submit', async () => {
    if (!row) return;
    const status = await setLoungeCustomStatus(row.id, 'submit');
    setRow({ ...row, status: status as LoungeCustomCharacterRow['status'] });
    setNotice({ kind: 'done', text: '공개 신청했어요. 검수가 끝나면 다른 사람도 대화할 수 있어요.' });
  });
  const portraitUrl = row ? loungeCustomPortrait(row) : null;
  // The image is drawn from what is saved, so changes that are not saved yet must be saved first.
  const unsaved = Boolean(row) && JSON.stringify(normalizeLoungeCustomSheet(sheet)) !== JSON.stringify(normalizeLoungeCustomSheet(row?.sheet));
  const usage = portraitUsage && portraitUsage !== 'off' ? portraitUsage : null;
  const canGenerate = Boolean(usage && usage.left > 0 && !unsaved && !busy);
  const chatCta = (where: 'save' | 'upload') => row && justSaved === where ? <div className="lounge-creator-next" role="status">
    {row.portrait_path
      ? <button type="button" className="lounge-character-cta" onClick={() => void startChat()} disabled={Boolean(busy)}>{busy === 'chat' ? <LoaderCircle size={16} className="lounge-spin" /> : <MessageCircle size={16} />}바로 대화 시작하기</button>
      : <><p>대표 사진을 올리면 {koreanWith(row.name)} 바로 대화할 수 있어요.</p><button type="button" className="lounge-character-secondary" onClick={() => portraitStep.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><Camera size={15} />대표 사진 올리러 가기</button></>}
  </div> : null;
  const rules = loungeCustomRules;

  return <main className="lounge-character lounge-creator">
    <nav className="lounge-character-nav"><Link to="/" className="lounge-character-back"><ArrowLeft size={15} /> 사석</Link></nav>
    <header className="lounge-creator-head">
      <span className="lounge-character-eyebrow">나만의 캐릭터 · 한 사람당 {loungeCustomLimit}개</span>
      <h1>{editId ? `${row?.name ?? '캐릭터'} 고치기` : '캐릭터 만들기'}</h1>
      <p>네 가지만 적으면 돼요. 쓰기 어려우면 이름·나이·직업만 적고 AI에게 맡겨 보세요. 저장하면 검수를 거쳐 대화할 수 있어요.{row && <> 지금 상태: <b>{statusLabels[row.status]}</b>{row.status === 'rejected' && row.review_note && ` · ${row.review_note}`}</>}</p>
    </header>

    <section className="lounge-creator-step">
      <h2><span>1</span> 기본 정보</h2>
      <div className="lounge-creator-grid">
        <Field label="이름" hint={`${rules.name[1]}자 이내`} problem={problemFor('name')}><input value={sheet.name} maxLength={rules.name[1]} onChange={event => set('name', event.target.value)} placeholder="예: 한지안" /></Field>
        <Field label="나이" hint="20세 이상 성인" problem={problemFor('age')}><input type="number" min={20} max={80} value={sheet.age} onChange={event => set('age', Number(event.target.value))} /></Field>
        <Field label="성별" problem={problemFor('gender')}><select value={sheet.gender} onChange={event => changeGender(event.target.value as LoungeCustomGender)}><option value="female">여성</option><option value="male">남성</option><option value="other">밝히지 않음</option></select></Field>
        <Field label="직업" problem={problemFor('job')}><input value={sheet.job} maxLength={rules.job[1]} onChange={event => set('job', event.target.value)} placeholder="예: 새벽 라디오 PD" /></Field>
      </div>
      <div className="lounge-creator-ai">
        <Field label="AI에게 맡기기" hint="이름·나이·직업만 적고, 떠오르는 분위기가 있으면 한 줄 (선택)"><input value={sheet.concept} maxLength={rules.concept[1]} onChange={event => set('concept', event.target.value)} placeholder="예: 겉으로는 무심한데 남의 사연은 끝까지 들어 주는 사람" /></Field>
        <button type="button" className="lounge-character-secondary" onClick={() => void draft()} disabled={Boolean(busy)}>{busy === 'draft' ? <LoaderCircle size={16} className="lounge-spin" /> : <Wand2 size={16} />}{drafted ? 'AI로 다시 쓰기' : 'AI로 2~4번 쓰기'}</button>
      </div>
    </section>

    <section className="lounge-creator-step">
      <h2><span>2</span> 캐릭터 소개</h2>
      <Field label="어떤 사람인가요?" hint="하는 일, 자라 온 과정, 삶에서 중요했던 일" problem={problemFor('intro')}>
        <textarea rows={7} value={sheet.intro} maxLength={rules.intro[1]} onChange={event => set('intro', event.target.value)} placeholder="예: 대학 방송국에서 처음 마이크를 잡았고, 남의 이야기를 고르는 일이 좋아 PD가 됐다. 첫 생방송에서 사연을 잘못 읽어 청취자를 울린 뒤로, 한 줄도 끝까지 듣고 고른다." />
      </Field>
    </section>

    <section className="lounge-creator-step">
      <h2><span>3</span> 캐릭터 성격</h2>
      <Field label="어떤 성격과 말투인가요?" hint="가치관과 말투를 함께" problem={problemFor('personality')}>
        <textarea rows={5} value={sheet.personality} maxLength={rules.personality[1]} onChange={event => set('personality', event.target.value)} placeholder="예: 빈말을 싫어하고 끝까지 듣는다. 말은 짧고 차분한 존댓말이며, 가끔 마른 농담을 한다." />
      </Field>
    </section>

    <section className="lounge-creator-step">
      <h2><span>4</span> 취향</h2>
      <Field label="무엇을 좋아하고 싫어하나요?" hint="관심 분야, 좋아하는 것, 싫어하는 것" problem={problemFor('tastes')}>
        <textarea rows={5} value={sheet.tastes} maxLength={rules.tastes[1]} onChange={event => set('tastes', event.target.value)} placeholder={'관심 분야: 오래된 노래, 새벽 라디오\n좋아하는 것: 따뜻한 보리차, 비 오는 날\n싫어하는 것: 생색내기, 시끄러운 회식'} />
      </Field>
    </section>

    <section className="lounge-creator-step">
      <h2><span>5</span> 목소리</h2>
      <p className="lounge-character-lead">음성 대화에서 쓰는 목소리예요. ▶를 눌러 들어 보고 고르세요. 성별을 바꾸면 그 성별의 목소리 세 가지가 나와요.</p>
      <div className="lounge-creator-voices" role="radiogroup" aria-label="목소리">
        {loungeListedVoicePresets(sheet.gender).map(preset => <div key={preset.id} className={`lounge-creator-voice-card ${voice === preset.id ? 'selected' : ''}`}>
          <button type="button" role="radio" aria-checked={voice === preset.id} className="lounge-creator-voice-pick" onClick={() => { setVoice(preset.id); listen(preset.id); }}><strong>{preset.label}</strong><small>{preset.note}</small></button>
          <button type="button" className="lounge-creator-voice-play" aria-label={`${preset.label} 미리 듣기`} onClick={() => listen(preset.id)}><Play size={15} /></button>
        </div>)}
      </div>
    </section>

    <section className="lounge-creator-step">
      <h2><span>6</span> 시작 프롤로그 <small>선택</small></h2>
      <p className="lounge-character-lead">첫 대화가 시작되기 전의 이야기예요. 적어 두면 첫 대화가 이 장면에서 이야기처럼 시작해요. 비워 두면 편한 대화로 시작해요.</p>
      <Field label="프롤로그" hint="'당신'이 겪는 장면으로, 그가 말을 거는 순간까지" problem={problemFor('prologue')}>
        <textarea rows={8} value={sheet.prologue} maxLength={rules.prologue[1]} onChange={event => set('prologue', event.target.value)} placeholder={'예: 비가 그친 새벽 두 시, 방송국 로비는 텅 비어 있다. 막차를 놓친 당신이 자판기 앞에 서 있을 때, 엘리베이터 문이 열리고 낯익은 목소리가 들린다.\n\n"이 시간에 여기서 뭐 해요?"'} />
      </Field>
      <div className="lounge-creator-grid">
        <Field label="나의 역할" hint="이 이야기에서 나는 누구인가요" problem={problemFor('userRole')}><input value={sheet.userRole} maxLength={rules.userRole[1]} onChange={event => set('userRole', event.target.value)} placeholder="예: 새벽 라디오에 사연을 보내던 청취자" /></Field>
        <Field label="둘의 관계" hint="어디서 시작하나요" problem={problemFor('storyRelationship')}><input value={sheet.storyRelationship} maxLength={rules.storyRelationship[1]} onChange={event => set('storyRelationship', event.target.value)} placeholder="예: 오늘 처음 얼굴을 보는 사이. 목소리만은 오래 알았다." /></Field>
      </div>
      <Field label="첫 대화 장소" hint="프롤로그 끝에서 두 사람이 머무는 자리"><input value={sheet.storyPlace ?? ''} maxLength={200} onChange={event => set('storyPlace', event.target.value)} placeholder="예: 산악회 버스 안, 나란히 앉은 뒷자리" /></Field>
      <button type="button" className="lounge-character-secondary" onClick={() => void writePrologue()} disabled={Boolean(busy)}>{busy === 'prologue' ? <LoaderCircle size={16} className="lounge-spin" /> : <BookOpen size={16} />}{sheet.prologue ? 'AI로 프롤로그 다듬기' : 'AI로 프롤로그 쓰기'}</button>
    </section>

    <section className="lounge-creator-step lounge-creator-more">
      <details>
        <summary>더 다듬기 <small>선택 · 비워 두면 AI가 채워요</small></summary>
        <Field label="한 줄 소개" hint={`${rules.tagline[0]}~${rules.tagline[1]}자`} problem={problemFor('tagline')}><input value={sheet.tagline} maxLength={rules.tagline[1]} onChange={event => set('tagline', event.target.value)} /></Field>
        <Field label="외모" hint="소개 화면에 보여요" problem={problemFor('look')}><textarea rows={2} value={sheet.look} maxLength={rules.look[1]} onChange={event => set('look', event.target.value)} /></Field>
        <Field label="첫 인사" problem={problemFor('greeting')}><input value={sheet.greeting} maxLength={rules.greeting[1]} onChange={event => set('greeting', event.target.value)} /></Field>
        <h3>관계 유형</h3>
        <div className="lounge-creator-choices" role="radiogroup" aria-label="관계 유형">
          {relationshipTemplateIds.map(id => <button key={id} type="button" role="radio" aria-checked={template === id} onClick={() => setTemplate(id)}><strong>{relationshipTemplates[id].label}</strong><small>{relationshipTemplates[id].description}</small></button>)}
        </div>
        <label className="lounge-creator-check"><input type="checkbox" checked={flirtation} onChange={event => setFlirtation(event.target.checked)} /> 관계가 깊어지면 가벼운 플러팅을 허용해요 (노골적인 표현은 하지 않아요)</label>
        <div className="lounge-creator-grid">
          <Field label="대화할 장소"><select value={theme} onChange={event => setTheme(event.target.value)}>{loungeCustomThemes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field>
        </div>
      </details>
      {(!row || row.status === 'private' || row.status === 'rejected') && <label className="lounge-creator-check"><input type="checkbox" checked={wantPublic} onChange={event => setWantPublic(event.target.checked)} /> 다른 사람에게도 공개하고 싶어요 (관리자가 확인한 뒤 공개돼요. 신청하지 않으면 나만 볼 수 있어요)</label>}
      <button type="button" className="lounge-character-cta" onClick={() => void save()} disabled={Boolean(busy)}>{busy === 'save' ? <LoaderCircle size={16} className="lounge-spin" /> : <Check size={16} />}{busy === 'save' ? '검수하는 중…' : row ? '고친 내용 저장' : '저장하기'}</button>
      {chatCta('save')}
    </section>

    {row && <section className="lounge-creator-step" ref={portraitStep}>
      <h2><span>7</span> 대표 사진</h2>
      <div className="lounge-creator-portrait">
        <figure>{portraitUrl ? <img src={portraitUrl} alt={`${row.name}의 대표 사진`} /> : <span><Camera size={28} />아직 사진이 없어요</span>}</figure>
        <div>
          <p className="lounge-character-lead">위에 적은 캐릭터 내용을 모두 합쳐 AI가 대표 사진을 그려 주거나, 가지고 있는 사진을 올려 주세요(JPG·PNG·WebP). 직접 올린 사진은 횟수와 상관없이 올릴 수 있어요.</p>
          <div className="lounge-creator-upload">
            <h3>AI로 만들기</h3>
            <p className="lounge-character-lead" role="status">{portraitUsage === null ? '이번 달 남은 횟수를 불러오는 중…' : portraitUsage === 'off'
              ? 'AI 이미지 만들기는 지금 쓸 수 없어요. 사진을 직접 올려 주세요.'
              : `이번 달 AI 이미지 ${usage!.left}번 남음 (한 달 ${usage!.limit}번, ${usage!.used}번 사용) · ${resetDate(usage!.resetAt)}에 다시 채워져요. 만들지 못하면 횟수는 차감되지 않아요.`}</p>
            {unsaved && usage && usage.left > 0 && <p className="lounge-character-lead">고친 내용이 아직 저장되지 않았어요. 저장한 뒤에 만들 수 있어요.</p>}
            <button type="button" className="lounge-character-secondary" onClick={() => void generate()} disabled={!canGenerate}>{busy === 'generate' ? <LoaderCircle size={15} className="lounge-spin" /> : <Wand2 size={15} />}{busy === 'generate' ? '그리는 중… (최대 1분)' : aiDraft ? 'AI 이미지 다시 만들기 (횟수 1번 사용)' : 'AI 이미지 만들기 (횟수 1번 사용)'}</button>
            <p className="lounge-character-lead">AI가 만든 가상의 성인 인물 이미지예요. 실존 인물과 닮지 않게, 노골적이지 않게 만들어요. 안전 기준에 맞지 않는 설정은 만들어지지 않아요.</p>
            {aiDraft && <div className="lounge-creator-ai-draft"><img src={aiDraft.url} alt={`${row.name}의 AI 이미지`} />
              <button type="button" className="lounge-character-cta" onClick={() => void chooseAiDraft()} disabled={Boolean(busy)}>{busy === 'choose' ? <LoaderCircle size={16} className="lounge-spin" /> : <Check size={16} />}이 이미지를 대표 사진으로 정하기</button></div>}
            <h3>내 사진 올리기</h3>
            <label className="lounge-creator-check"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> 직접 만들었거나 쓸 권리가 있는 이미지이고, 실존 인물을 흉내 내지 않아요.</label>
            <label className={`lounge-character-secondary ${!consent || busy ? 'disabled' : ''}`}>{busy === 'upload' ? <LoaderCircle size={15} className="lounge-spin" /> : <Upload size={15} />}{portraitUrl ? '다른 이미지로 바꾸기' : '내 이미지 올리기'}
              <input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={!consent || Boolean(busy)} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void upload(file); }} /></label>
          </div>
        </div>
      </div>
      {chatCta('upload')}
    </section>}

    {row?.portrait_path && <section className="lounge-creator-step">
      <h2><span>8</span> 대화하기</h2>
      <div className="lounge-character-actions">
        <button type="button" className="lounge-character-cta" onClick={() => void startChat()} disabled={Boolean(busy)}>{busy === 'chat' ? <LoaderCircle size={16} className="lounge-spin" /> : <MessageCircle size={16} />}{koreanWith(row.name)} 대화 시작</button>
        {(row.status === 'private' || row.status === 'rejected') && <button type="button" className="lounge-character-secondary" onClick={() => void submit()} disabled={Boolean(busy)}><Send size={15} />공개 신청</button>}
        <Link className="lounge-character-secondary" to={`/lounge/characters/${row.id}`}>캐릭터 페이지</Link>
      </div>
    </section>}

    {notice && <p ref={noticeBox} className={`lounge-creator-notice ${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'}>{notice.text}</p>}
  </main>;
}
