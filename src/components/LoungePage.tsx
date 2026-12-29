import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, BookHeart, BookOpen, Camera, Coffee, Copy, Flag, Hand, Headphones, Heart, LoaderCircle, LogOut, MessageCircle, Mic, MicOff, Pause, Phone, Play, RefreshCw, Sparkles, Ticket, UserCog, Users, X, Image as ImageIcon } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { AppUser } from '../types';
import { getLoungeCharacter, koreanSubject, koreanWith } from '../lib/loungeCharacters';
import { startCallRingback } from '../lib/callRingback';
import { isLoungeWithdrawnHost, splitLoungeInnerVoice, readLoungeRoomBackground, loungeSceneAutoOn, loungeBlankScene, loungeRoomSceneTheme, type LoungeRoomBackground, getLoungeHost, getLoungeHostLoudness, loungeDefaultSpeechEngine, type LoungeSpeechEngine, getLoungeTheme, getLoungeTopic, isLoungeChatRoom, isLoungeRelationshipHost, loungeHelpOptions, loungeIsSolo, loungePresentMembers, loungeTopics, loungeMinimumParticipants, loungeHostCooldownMs, loungeCallChain, loungeSoloTiming, nextLoungeHostReason, previewHostReply, type LoungeHelpKind, type LoungeTopicBrief, type LoungeHostId, type LoungeThemeId, type LoungeMember, type LoungeMessage, type LoungeRoom, type LoungeTopicStudy, isLoungeCustomCharacterId } from '../lib/lounge';
import { chooseLoungeRoomBackground, makeLoungeRoomBackground, matchLoungeSceneBackground, setLoungeSceneAuto, type LoungeSpeechUsage, type LoungeCallUsage, tickLoungeCall, LoungeApiError, claimLoungeBroadcaster, controlLounge, controlLoungeSession, getMyLoungeBetaUsage, joinLounge, loadLounge, loadLoungeRelationship, loadLoungeSpeechUsage, postLoungeText, resumeLoungeChat, hasNewLoungeMessage, prepareLoungeTopic, requestLoungeHost, requestLoungePhoto, getMyLoungePhotoUsage, type LoungePhotoUsage, suggestLoungeReplies, requestLoungeModerator, setLoungeTopic, setLoungePersona, setLoungeVoice, setLoungeModel, suggestLoungeTopics, transcribeLoungeAudio, reviewLoungeInteraction, syncLoungeSafety, releaseLoungeRestriction } from '../lib/loungeApi';
import { readLoungeStream } from '../lib/loungeStream';
import { LoungeChatComposer, LoungeMessageText, LoungeTypewriterText } from './LoungeChatComposer';
import { LoungeReportDialog } from './LoungeReportDialog';
import { LoungeMessageActions, type LoungeMessageActionKind } from './LoungeMessageActions';
import { loungeLastReplyIds, loungeRewindPoints } from '../lib/loungeMessageActions';
import { loadLoungeRoomPhotos, signLoungeBackground, withPhotoUrls, type LoungePhotoView } from '../lib/loungeGallery';
import { LoungeBackgroundPicker } from './LoungeBackgroundPicker';
import { LoungeChatSettings, LoungeSettingsChoice, type LoungeSettingsItem } from './LoungeChatSettings';
import { LoungeMemorySheet } from './LoungeMemorySheet';
import { LoungePhotoGallerySheet, LoungePhotoRequestSheet } from './LoungePhotoSheet';
import { loadLoungePersonaPreference, loungePersonaToApply } from '../lib/loungePersonaPreference';
import { dictateLoungeAudio, listMyLoungePersonas, setLoungeRoomPersona, loadEarlierLoungeMessages, loungeHistoryPage, loadLoungeInnerVoice, saveLoungeInnerVoice, loadLoungeMessageVoice, loadLoungeMessageVoiceUsage, rewindLoungeChat, type LoungeMemoryBook, type LoungeMessageVoiceUsage } from '../lib/loungeApi';
import { loungePersonaStoryScenario, loungeRoomPersonaRow, loungeRoomPersonaStory, type LoungeMemberPersonaRow } from '../lib/loungePersonas';
import { useLoungeCustomCharacter } from '../lib/loungeCustomClient';
import { getLoungeChatModel, loungeDefaultChatModelId, loungeLessonChatModels, loungeRoomChatModelId } from '../lib/loungeModels';
import { LoungeModelPicker } from './LoungeModelPicker';
import { LoungeSpeechPicker } from './LoungeSpeechPicker';
import { LoungeCall } from './LoungeCall';
import { LoungeStoryIntro } from './LoungeStoryIntro';
import { LoungeStoryProgress } from './LoungeStoryProgress';
import { loungeStoryChoices, loungeStoryEpisodeAt, loungeStoryEpisodesOn, normalizeLoungeStoryState } from '../lib/loungeStory';
import { LoungeChatSidebar, LoungeChatsPage, LoungeSettingsPage, LoungeTabBar } from './LoungeTabs';
import { personalizeLoungeStory, storyPageParagraphs, type LoungeRoomScenario } from '../lib/loungeScenarios';
import { restrictedLoungeMembers } from '../lib/loungeInteraction';
import { isLoungeFreeStage, loungeSessionHostReason, newerLoungeSession, shouldAutoFinishLoungeTurn, type LoungeHostReason, type LoungeSession, type LoungeSessionAction } from '../lib/loungeSession';
import { LoungeSessionPanel } from './LoungeSessionPanel';
import { LoungeRelationship, type LoungeRelationshipChange } from './LoungeRelationship';
import type { RelationshipView } from '../lib/relationship/types';
import { createRelationship, describeRelationship, describeTurnChange, getRelationshipConfig, initialMood, processTurn, type RelationshipEventType } from '../lib/relationship';
import { LoungeHome, LoungeSpaceEntry, LoungeSpacePage, LoungeWaitWatcher } from './LoungeSpaces';
import { LoungeTopicPicker, type LoungeTopicPickerProps } from './LoungeTopicPicker';
import { LoungeHostPortrait } from './LoungeHostPortrait';
import { ProfileModal } from './ProfileModal';
import { LoungeIntroduction } from './LoungeIntroduction';
import { LoungeBusinessFooter } from './LoungeBusinessFooter';
import { LoungePricingPage } from './LoungePricing';
import { LoungeGuide } from './LoungeGuide';
import { trackMetaOnce } from '../lib/metaPixel';
import { LoungeReplyButton, LoungeReplyPanel, LoungeStoryChoicePanel, useLoungeReplies } from './LoungeReplySuggestions';
import { isLoungeConsultRoom, loungeConsultPickCount, readLoungeConsultState, type LoungeConsultState } from '../lib/loungeConsult';
import { LoungeConsultShown, LoungeHongsilBar, LoungeTarotPicker } from './LoungeTarot';
import { LoungeLessonBar, LoungeLessonFeedback, useLoungeLessonRoom } from './LoungeLesson';
import { LoungeTrainingBar } from './LoungeTraining';
import { LoungeClassBar, LoungeClassCritique } from './LoungeClass';
import { loungeClassBackground, loungeClassKindOf, type LoungeClassKind, loungeClassTrip, isLoungeTravelCompanion } from '../lib/loungeClass';
import type { LoungeTravelTripId } from '../lib/loungeClassContent';
import { isLoungeTrainer, loungeTrainingKindOf, type LoungeTrainingKind } from '../lib/loungeTraining';
import { isLoungeTutor } from '../lib/loungeLesson';
import { LoungeCallScheduleSheet } from './LoungeCallScheduleSheet';
import { incomingCallEnded, incomingLoungeRing, readCallReceivedAt } from '../lib/appIncomingCall';
import { startCallKeepAlive, stopCallKeepAlive } from '../lib/appCall';
import { useScreenWakeLock } from '../lib/useScreenWakeLock';
import { answerLoungeCall, disconnectLoungeCall, endLoungeCall, getLoungeCalls, requestLoungeCallGreeting } from '../lib/loungeApi';
import { loungeCallCasualGreetings, loungeCallGreetings, loungeCallGreetingUrl, loungeStartsScheduledLesson } from '../lib/loungeScheduledCall';
import { LoungeAfterTalk, LoungeFriendsPage, LoungeProfileCard } from './LoungeSocial';
import { useLoungeSocialStatus } from '../lib/useLoungeSocialStatus';
import { loungeDogyeomId } from '../lib/loungeDogyeom';
import { LoungeCharacterPage } from './LoungeCharacterPage';
import { LoungeCharacterCreator } from './LoungeCharacterCreator';
import { useLoungeAudio } from '../lib/useLoungeAudio';
import './LoungePage.css';
import './LoungeRoom.css';
import './LoungeNavy.css';

/** The pages outside a conversation are navy (2026-11-07). Set to false to go back to the light pages. */
const loungeNavyTheme = true;

type Props = { user: AppUser | null; onGuestRequest: () => Promise<void>; onLoginRequest: () => void; onSignupRequest?: () => void; onUserUpdate?: (user: AppUser) => void; onLogout?: () => Promise<void> };
const errorText = (error: unknown) => error instanceof Error ? error.message : '잠시 연결이 어려워요. 다시 시도해 주세요.';
// The profile is edited from the 설정 tab, so the header has no profile button (2026-11-03).
function LoungeHeader({ user, inRoom, introduction, pricing, guide, onLoginRequest, onSignupRequest, onLogout, loggingOut }: Props & { inRoom: boolean; introduction: boolean; pricing: boolean; guide: boolean; loggingOut: boolean; unread: number }) {
  return <header className="lounge-header">
    {inRoom && <Link to="/" className="lounge-back"><ArrowLeft size={17} /> 사석</Link>}
    <Link to="/" className="lounge-brand"><img className="lounge-brand-mark" src="/favicon.svg" alt="" width="32" height="32" /><strong><i className="lounge-brand-name"><img src="/brand/saseok-wordmark.png" alt="사석에서" width="156" height="43" /></i><b className="lounge-beta">Beta 테스트</b><span>음성과 분위기로, 진짜 대화는 사석에서</span></strong></Link>
    <div className="lounge-header-end">{!inRoom && <Link to="/lounge/about" className="lounge-about-link" aria-current={introduction ? 'page' : undefined}><Sparkles size={14} />서비스 소개</Link>}{!inRoom && <Link to="/lounge/guide" className="lounge-about-link lounge-guide-link" aria-current={guide ? 'page' : undefined}><BookOpen size={14} />이용 가이드</Link>}{!inRoom && <Link to="/lounge/pricing" className="lounge-about-link lounge-pricing-link" aria-current={pricing ? 'page' : undefined}><Ticket size={14} />요금제(안)</Link>}{!inRoom && <nav className="lounge-account" aria-label="내 계정">
      {user && !user.isAnonymous ? <>
        <Link to="/lounge/personas" className="lounge-persona-link" title="대화 속 나(페르소나)를 만들고 고쳐요"><UserCog size={15} aria-hidden="true" />페르소나</Link>
        {onLogout && <button type="button" className="lounge-account-logout" disabled={loggingOut} onClick={() => void onLogout()} aria-label="로그아웃" title="로그아웃"><LogOut size={17} /></button>}
      </> : <>
        {user?.isAnonymous && <span className="lounge-guest-label">게스트로 참여 중</span>}
        <button type="button" onClick={onLoginRequest}>로그인</button><button type="button" className="lounge-account-signup" onClick={onSignupRequest ?? onLoginRequest}>회원가입</button>
      </>}
    </nav>}</div>
  </header>;
}
const portraitWidthKey = 'lounge-portrait-width';
const portraitLimits = { min: 150, max: 440 };
const readPortraitWidth = () => { try { const saved = Number(localStorage.getItem(portraitWidthKey)); return saved >= portraitLimits.min && saved <= portraitLimits.max ? saved : undefined; } catch { return undefined; } };
/**
 * One to one on a computer (2026-11-03): the line between the character's photo and the conversation can be dragged
 * left or right, or moved with the arrow keys, and the photo grows and shrinks with its column. A double click puts it
 * back. The width is kept in this browser; the column is only resizable where it sits beside the conversation.
 */
function LoungePortraitResizer({ room }: { room: { readonly current: HTMLElement | null } }) {
  const [width, setWidth] = useState(readPortraitWidth);
  const drag = useRef<{ x: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const element = room.current;
    if (!element) return;
    if (width === undefined) { element.style.removeProperty('--lounge-portrait-drag'); element.removeAttribute('data-portrait-width'); }
    else { element.style.setProperty('--lounge-portrait-drag', `${width}px`); element.setAttribute('data-portrait-width', ''); }
    try { if (width === undefined) localStorage.removeItem(portraitWidthKey); else localStorage.setItem(portraitWidthKey, String(width)); } catch { /* kept for this visit only */ }
  }, [width, room]);
  // Never wider than about half the space, so the conversation keeps room.
  const clamp = (value: number, column: HTMLElement | null) => {
    const space = column?.closest<HTMLElement>('.lounge-conversation-space')?.getBoundingClientRect().width ?? 1000;
    return Math.round(Math.min(portraitLimits.max, space * 0.5, Math.max(portraitLimits.min, value)));
  };
  const current = (handle: HTMLElement) => width ?? handle.parentElement?.getBoundingClientRect().width ?? 210;
  return <div className="lounge-portrait-resizer" role="separator" aria-orientation="vertical" aria-label="캐릭터 사진 칸 너비" title="끌어서 사진 칸 너비를 바꿔요 · 두 번 누르면 처음대로" tabIndex={0}
    aria-valuemin={portraitLimits.min} aria-valuemax={portraitLimits.max} aria-valuenow={width}
    onPointerDown={event => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); drag.current = { x: event.clientX, width: current(event.currentTarget) }; }}
    onPointerMove={event => { if (drag.current) setWidth(clamp(drag.current.width + event.clientX - drag.current.x, event.currentTarget.parentElement)); }}
    onPointerUp={event => { drag.current = null; event.currentTarget.releasePointerCapture(event.pointerId); }}
    onPointerCancel={() => { drag.current = null; }}
    onDoubleClick={() => setWidth(undefined)}
    onKeyDown={event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      setWidth(clamp(current(event.currentTarget) + (event.key === 'ArrowRight' ? 20 : -20), event.currentTarget.parentElement));
    }} />;
}

export function LoungePage(props: Props) {
  const { roomId, characterId, spaceId, entry, editId } = useParams();
  const location = useLocation();
  const incomingRing = incomingLoungeRing(roomId, location.search);
  const callReceivedAt = (location.state as { callReceivedAt?: number } | null)?.callReceivedAt ?? readCallReceivedAt();
  const creating = location.pathname === '/lounge/create' || Boolean(editId);
  const introduction = roomId === 'about';
  const friendsPage = roomId === 'friends';
  const chatsPage = roomId === 'chats';
  const settingsPage = roomId === 'settings';
  const pricingPage = roomId === 'pricing';
  const guidePage = roomId === 'guide';
  const inRoom = Boolean(roomId && !introduction && !friendsPage && !chatsPage && !settingsPage && !pricingPage && !guidePage);
  // On a computer, the home, the "사석" list and the settings have the conversations' list under the header at the left (2026-11-17).
  const chatSidebarPage = Boolean(!inRoom && (chatsPage || settingsPage || (!roomId && !creating && !characterId && !spaceId)));
  // The member can fold the sidebar away to the left; the choice is kept in this browser.
  const [chatSidebarHidden, setChatSidebarHidden] = useState(() => { try { return localStorage.getItem('lounge-chat-sidebar') === 'hidden'; } catch { return false; } });
  const setSidebarHidden = (hidden: boolean) => { setChatSidebarHidden(hidden); try { localStorage.setItem('lounge-chat-sidebar', hidden ? 'hidden' : 'shown'); } catch { /* it is only remembered for this visit */ } };
  const chatSidebar = chatSidebarPage;
  const social = useLoungeSocialStatus(props.user);
  const navigate = useNavigate();
  // After leaving a conversation with other people, members rate them and pick friends back in the lounge.
  const afterTalk = (location.state as { afterTalk?: string } | null)?.afterTalk;
  const [showProfile, setShowProfile] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [accountError, setAccountError] = useState('');
  const logout = async () => {
    if (!props.onLogout || loggingOut) return;
    setLoggingOut(true); setAccountError('');
    try { await props.onLogout(); setShowProfile(false); } catch (error) { setAccountError(errorText(error)); } finally { setLoggingOut(false); }
  };
  return <><div className={`lounge-page ${loungeNavyTheme ? 'lounge-navy' : ''} ${inRoom ? 'has-room' : introduction ? 'has-introduction' : guidePage ? 'has-guide' : ''} ${inRoom ? '' : 'has-tabs'} ${chatSidebar ? 'has-chat-sidebar' : ''} ${chatSidebar && chatSidebarHidden ? 'chat-sidebar-collapsed' : ''}`}><LoungeHeader {...props} inRoom={inRoom} introduction={introduction} pricing={pricingPage} guide={guidePage} onLogout={props.onLogout ? logout : undefined} loggingOut={loggingOut} unread={social.unread} />{chatSidebar && <LoungeChatSidebar user={props.user ?? null} collapsed={chatSidebarHidden} onToggle={() => setSidebarHidden(!chatSidebarHidden)} />}{accountError && <p className="lounge-account-error" role="alert">{accountError}</p>}{creating ? <LoungeCharacterCreator key={editId ?? 'new'} user={props.user} editId={editId} onLoginRequest={props.onLoginRequest} /> : characterId ? <LoungeCharacterPage key={characterId} id={characterId} user={props.user} onLoginRequest={props.onLoginRequest} /> : spaceId && entry ? <LoungeSpaceEntry key={location.key} spaceId={spaceId} entry={entry} user={props.user} onGuestRequest={props.onGuestRequest} onLoginRequest={props.onLoginRequest} /> : spaceId ? <LoungeSpacePage key={spaceId} spaceId={spaceId} user={props.user} onGuestRequest={props.onGuestRequest} /> : introduction ? <LoungeIntroduction /> : guidePage ? <LoungeGuide /> : pricingPage ? <LoungePricingPage user={props.user} onLoginRequest={props.onLoginRequest} /> : chatsPage ? <LoungeChatsPage user={props.user} onLoginRequest={props.onLoginRequest} /> : settingsPage ? <LoungeSettingsPage user={props.user} onProfileRequest={() => setShowProfile(true)} onLoginRequest={props.onLoginRequest} onSignupRequest={props.onSignupRequest} onLogout={props.onLogout ? logout : undefined} loggingOut={loggingOut} /> : friendsPage ? <LoungeFriendsPage user={props.user} onLoginRequest={props.onLoginRequest} onNotesRead={social.refresh} onProfileRequest={() => setShowProfile(true)} /> : roomId === 'preview' ? <LoungePreview /> : roomId ? <LoungeRoomPage key={incomingRing ?? roomId} roomId={roomId} incomingRing={incomingRing} callReceivedAt={callReceivedAt} {...props} /> : <LoungeHome user={props.user} onGuestRequest={props.onGuestRequest} />}{!inRoom && roomId !== 'preview' && <LoungeBusinessFooter />}{!inRoom && <LoungeTabBar unread={social.unread} />}</div>{afterTalk && !inRoom && props.user && !props.user.isAnonymous && <LoungeAfterTalk roomId={afterTalk} onDone={() => navigate(location.pathname, { replace: true, state: null })} />}<LoungeWaitWatcher user={props.user} />{showProfile && !inRoom && props.user && !props.user.isAnonymous && props.onUserUpdate && <ProfileModal key={props.user.id} user={props.user} onClose={() => setShowProfile(false)} onProfileUpdated={props.onUserUpdate} serviceName="사석" />}</>;
}

// The preview shows the picker with an example month: ElevenLabs partly used, Typecast not open yet.
const previewSpeechUsage: LoungeSpeechUsage = {
  'eleven-v4-turbo': { available: true, member: true, allowed: true, used: 1700, left: 3300, limit: 5000 },
  typecast: { available: false, member: true, allowed: true, used: 0, left: 5000, limit: 5000 },
};
/** A tapped message of the member's own one-to-one chat (LoungeMessageActions): `rewind` when its turns can be gone back to. `goBack` and `regenerate` return where the chat now ends (the first message removed). */
type LoungeMessageActionHandlers = { rewind: boolean; voice: (id: number) => Promise<{ url: string; usage: LoungeMessageVoiceUsage }>; usage: () => Promise<LoungeMessageVoiceUsage | null>; goBack: (id: number) => Promise<number>; regenerate: (id: number) => Promise<number> };
type RoomViewProps = { /** An English lesson room (loungeLesson.ts): the tutor's name, for the 단어장 button. */ lessonTutor?: string; lessonRoomId?: string; /** The models this room offers, when not the usual ones (an English lesson's 루나 and 하이쿠). */ chatModels?: ReadonlyArray<{ id: string; label: string; description: string }>; /** The lesson's or the training's state (the room's story_state), for the task card or the training's status. */ lessonState?: unknown; /** A 실전 훈련 room (loungeTraining.ts): its kind. */ trainingKind?: LoungeTrainingKind; /** A 클래스 room (loungeClass.ts): its kind. */ classKind?: LoungeClassKind; /** A travel class's trip (Italy or the national parks). */ classTrip?: LoungeTravelTripId; messageActions?: LoungeMessageActionHandlers; /** The month's minutes in calls (shown on the call screen). */ callUsage?: (LoungeCallUsage & { at: number }) | null; /** The call is ringing: the character has not picked up yet. */ ringing?: boolean; /** 홍실당 상담's state: the tarot deck to pick from and the cards drawn for the reading. */ consult?: LoungeConsultState | null; /** A one-to-one chat's settings menu (beside 나가기): its items and its choices. */ settingsItems?: LoungeSettingsItem[]; settingsChoices?: ReactNode; /** False when the member hides the character's inner voices (대화 설정 › 속마음). */ innerVoice?: boolean; scenario?: LoungeRoomScenario | null; /** Where a story in episodes stands (LoungeStoryProgress). */ storyProgress?: ReactNode; /** The choices the character's last reply put to the member (LoungeStoryChoicePanel). */ storyChoice?: { id: string; label: string; choices: string[] }; sceneImage?: string | null; /** The empty space instead of a place (the background sheet's 빈 공간). */ sceneBlank?: boolean; backgroundPicker?: ReactNode; chatModel?: string; onModelChange?: (model: string) => void; speechEngine?: LoungeSpeechEngine; onSpeechEngineChange?: (engine: LoungeSpeechEngine) => void; speechUsage?: LoungeSpeechUsage; modelBusy?: boolean; photos?: LoungePhotoView[]; photoPending?: boolean; photosLeft?: number | null; onPhotoRequest?: () => void; chat?: boolean; chatHostText?: string; onVoiceToggle?: () => void; voiceBusy?: boolean; voiceLocked?: boolean; replySuggest?: { suggest: () => Promise<string[]>; send: (text: string) => Promise<void> }; place?: string; topicPicker?: LoungeTopicPickerProps; relationship?: RelationshipView | null; relationshipChange?: LoungeRelationshipChange | null; topicBrief?: LoungeTopicBrief | null; now?: number; onReleaseRestriction?: (userId: string) => Promise<void>; guidedSession?: boolean; session?: LoungeSession | null; sessionNames?: Record<string, string>; onSessionAction?: (action: LoungeSessionAction) => Promise<void>; study?: LoungeTopicStudy | null; theme?: LoungeThemeId; liveHostText?: string; hostId: LoungeHostId; topic: string; capacity: number; messages: LoungeMessage[]; members: Array<{ id: string; name: string; muted: boolean; warnings?: number; restrictedUntil?: string | null; avatarIndex?: number; avatarUrl?: string }>; speakers: string[]; aiSpeaking: boolean; pending: boolean; status: string; remaining: string; preview?: boolean; micOn: boolean; connected: boolean; connecting?: boolean; audioReady?: boolean; starting?: boolean; isHost: boolean; error: string; onConnect: () => void; onMic: () => void; onAsk: (kind: Exclude<LoungeHelpKind, 'direct'>) => void; helpRequested?: boolean; onStart: () => void; onLeave: () => void; inviteUrl?: string; currentUserId?: string; demoPlaying?: boolean; onDemoToggle?: () => void; roomId?: string; socialMember?: boolean };

function LoungeTopicDescription({ brief }: { brief: LoungeTopicBrief }) {
  const category = getLoungeTopic(brief.category);
  return <details className="lounge-study-notes lounge-topic-description"><summary><MessageCircle size={14} />방장이 소개하는 오늘의 대화</summary><div>
    <strong>{category?.title}{brief.category === 'media' && ` · ${brief.subcategory === 'film' ? '영화' : brief.subcategory === 'book' ? '책' : '방송'}`}</strong>
    {brief.category === 'media' && <p>감상 후 대화 · 결말과 반전 포함</p>}
    {brief.work_title && <p>{brief.work_title}{brief.creator && ` · ${brief.subcategory === 'book' ? '저자' : '감독'} ${brief.creator}`}</p>}
    <h3>방을 만든 이유</h3><p>{brief.reason}</p><h3>함께 나누고 싶은 이야기</h3><p>{brief.discussion}</p>
  </div></details>;
}

function LoungeStudyNotes({ study }: { study: LoungeTopicStudy }) {
  const labels = { scene_fact: '확인한 장면', director_statement: '감독의 설명', critic_interpretation: '평론가의 해석', ai_inference: 'AI의 해석 가능성' };
  return <details className="lounge-study-notes"><summary><Sparkles size={14} />{study.confidence === 'verified' ? '사회자가 준비한 주제 자료' : '주제를 조금 더 확인하고 싶어요'}</summary><div>
    <strong>{study.title}</strong><p>{study.overview}</p>{study.confidence === 'uncertain' && <p>{study.clarification}</p>}
    {study.facts.length > 0 && <ul>{study.facts.map((fact, index) => <li key={index}>{fact}</li>)}</ul>}
    {study.film_research && <section className="lounge-film-cards" aria-label="장면에 근거한 영화 대화 카드"><p>{study.film_research.coverage === 'limited' ? '장면 분석 원문을 충분히 확보하지 못했어요. 직접 기억하는 장면과 준비된 주제 자료로 이야기해요.' : '원문 자료를 바탕으로 준비한 장면별 이야기예요. 결말과 반전도 함께 다뤄요.'}</p>
      {study.film_research.cards.map(card => <details key={card.id} className="lounge-film-card"><summary>{card.question}{card.spoiler === 'ending' && <span>결말 · 반전</span>}</summary><div>
        <h3>장면과 선택</h3><p>{card.scene}</p><p>{card.conflict}</p>
        <h3>자료에서 확인한 근거</h3>{card.evidence.map((item,index) => <div key={index}><b>{labels[item.kind]}</b><p>{item.text}</p>{item.source_urls.map(url => <a key={url} href={url} target="_blank" rel="noopener noreferrer">{study.film_research?.materials.find(material => material.url === url)?.title || '근거 자료'} ↗</a>)}</div>)}
        <h3>다르게 볼 수 있는 지점</h3>{card.interpretations.map((item,index) => <div key={index}><b>{labels[item.kind]}</b><p>{item.text}</p><p>{item.basis}</p>{item.source_urls.map(url => <a key={url} href={url} target="_blank" rel="noopener noreferrer">{study.film_research?.materials.find(material => material.url === url)?.title || '해석 자료'} ↗</a>)}</div>)}
      </div></details>)}
    </section>}
    {study.sources.length > 0 && <nav aria-label="주제 조사 출처">{study.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.title} ↗</a>)}</nav>}<small>자료를 바탕으로 대화해요. 해석에는 여러 관점이 있을 수 있어요.</small>
  </div></details>;
}

function LoungePortrait({ index, name, url }: { index?: number; name: string; url?: string }) {
  const valid = Number.isInteger(index) && index! >= 0 && index! < 6;
  const [failed, setFailed] = useState<string>();
  if (url && failed !== url) return <span className="lounge-portrait custom"><img src={url} alt={`${name}의 라운지 아바타`} onError={() => setFailed(url)} /></span>;
  return <span className={`lounge-portrait ${valid ? 'illustrated' : 'initials'}`} role="img" aria-label={valid ? `${name}의 캐리커처 아바타` : `${name}의 기본 프로필`}>{valid ? <img className="lounge-portrait-sprite" src="/lounge/avatar-portraits.png" alt="" style={{ left: `${-(index! % 3) * 100}%`, transform: index! < 3 ? 'none' : 'translateY(-50%)' }} /> : name.slice(0, 1)}</span>;
}
function VoiceWave({ active }: { active: boolean }) {
  return <span className={`lounge-voice-bars ${active ? 'active' : ''}`} aria-hidden="true">{[0, 1, 2, 3, 4].map(bar => <i key={bar} style={{ animationDelay: `${bar * .11}s` }} />)}</span>;
}
// Same breakpoint as the desktop room layout in LoungeRoom.css.
const desktopLayoutQuery = '(min-width: 761px) and (min-height: 501px)';
const desktopLayout = () => typeof window !== 'undefined' && window.matchMedia(desktopLayoutQuery).matches;
const subscribeDesktopLayout = (onChange: () => void) => {
  const query = window.matchMedia(desktopLayoutQuery);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

const noMessages: LoungeMessage[] = [];
// A message voice's address lasts an hour (api/lounge.ts signs it so); it is used again for 50 minutes of it.
const voiceKept = (url: string) => ({ url, at: Date.now() });
const voiceStillValid = (kept?: { at: number }) => Boolean(kept && Date.now() - kept.at < 50 * 60_000);
function RoomView(props: RoomViewProps) {
  // 영어 수업 (LoungeLesson.tsx): the member's book and the lesson's judgement of their words, read again after each reply.
  const lessonRoom = useLoungeLessonRoom(props.lessonRoomId, Boolean(props.lessonTutor) && !props.preview, props.messages);
  const host = getLoungeHost(props.hostId);
  const theme = getLoungeTheme(props.theme);
  // A member's profile card opens from their portrait; after a conversation people can rate each other and pick friends.
  const [profileFor, setProfileFor] = useState<{ id: string; name: string; avatarUrl?: string } | null>(null);
  const [afterTalkOpen, setAfterTalkOpen] = useState(true);
  const [sendError, setSendError] = useState('');
  const [copied, setCopied] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [reporting, setReporting] = useState<{ id: number; text: string } | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const journalId = useId();
  const helpMenuId = useId();
  const roomElement = useRef<HTMLElement>(null);
  const journalPanel = useRef<HTMLElement>(null);
  const journalToggle = useRef<HTMLButtonElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const ownSafety = props.members.find(member => member.id === props.currentUserId);
  const restricted = Date.parse(ownSafety?.restrictedUntil ?? '') > (props.now ?? 0);
  const latestHost = props.messages.filter(message => message.kind === 'host').at(-1);
  const participantMessages = props.messages.filter(message => message.kind === 'human').slice(-12);
  // A member's one-to-one chat shows its whole record, not only the newest messages: the first page of earlier ones loads
  // as the chat opens, more as the log is scrolled to its top. The story's prologue, which opens the record, is shown
  // once nothing older is left (2026-11-06).
  const historyChat = Boolean(props.chat && props.capacity === 1 && props.roomId && !props.preview);
  const [history, setHistory] = useState<{ room?: string; list: LoungeMessage[]; state: 'loading' | 'more' | 'done' }>({ list: [], state: 'loading' });
  const historyHere = history.room === props.roomId;
  const earlier = historyHere ? history.list : noMessages;
  const historyState = historyChat ? historyHere ? history.state : 'loading' : 'done';
  const recordMessages = useMemo(() => {
    if (!earlier.length) return props.messages;
    const seen = new Set<number>(), merged: LoungeMessage[] = [];
    for (const message of [...earlier, ...props.messages]) if (!seen.has(message.id)) { seen.add(message.id); merged.push(message); }
    return merged.sort((a, b) => a.id - b.id);
  }, [earlier, props.messages]);
  // The story's prologue stays above a chat that has only just begun; a conversation that is being continued shows its record
  // alone, from the first message it has, scrolled back through (2026-11-07).
  const loungePrologueMaxMessages = 6;
  const conversationMessages = historyChat ? recordMessages.filter(message => message.kind === 'host' || message.kind === 'human')
    : props.messages.filter(message => message.kind === 'host' || participantMessages.includes(message)).slice(-24);
  const participantLog = useRef<HTMLDivElement>(null);
  const participantSeats = useRef<HTMLDivElement>(null);
  const followParticipantLog = useRef(true);
  const historyBusy = useRef(false);
  const historyAnchor = useRef<{ height: number; top: number } | null>(null);
  const historyStarted = useRef<string | null>(null);
  const loadEarlier = useCallback(async (roomId: string, beforeId?: number) => {
    if (historyBusy.current) return;
    historyBusy.current = true;
    const element = participantLog.current;
    historyAnchor.current = element ? { height: element.scrollHeight, top: element.scrollTop } : null;
    setHistory(previous => ({ room: roomId, list: previous.room === roomId ? previous.list : [], state: 'loading' }));
    try {
      const page = await loadEarlierLoungeMessages(roomId, beforeId);
      setHistory(previous => ({ room: roomId, list: [...page, ...(previous.room === roomId ? previous.list : [])], state: page.length >= loungeHistoryPage ? 'more' : 'done' }));
    } catch {
      historyAnchor.current = null;
      setHistory(previous => ({ room: roomId, list: previous.room === roomId ? previous.list : [], state: 'done' }));
    } finally { historyBusy.current = false; }
  }, []);
  const oldestLoaded = Math.min(earlier[0]?.id ?? Infinity, props.messages[0]?.id ?? Infinity);
  const loadMoreHistory = () => { if (historyChat && props.roomId && historyState === 'more') void loadEarlier(props.roomId, Number.isFinite(oldestLoaded) ? oldestLoaded : undefined); };
  // A chat opens with the first page of its earlier messages, once for each room.
  useEffect(() => {
    if (!historyChat || !props.roomId || historyStarted.current === props.roomId) return;
    historyStarted.current = props.roomId;
    void loadEarlier(props.roomId, props.messages[0]?.id);
  // Only the room decides: later changes to the newest messages do not reload the record.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyChat, props.roomId, loadEarlier]);
  // After earlier messages are added above, a log that was scrolled up stays where the reader was.
  useLayoutEffect(() => {
    const element = participantLog.current, anchor = historyAnchor.current;
    if (!element || !anchor) return;
    historyAnchor.current = null;
    if (!followParticipantLog.current) element.scrollTop = anchor.top + element.scrollHeight - anchor.height;
  }, [history.list]);
  const reply = useLoungeReplies(props.replySuggest, false);
  // On desktop the newest bubble is held near the top of the log, in every room and with every host. Phones keep it pinned to the bottom.
  const spotlightLatest = useSyncExternalStore(subscribeDesktopLayout, desktopLayout, () => false);
  const spotlightAnchor = useRef(0);
  const latestParticipantMessageId = participantMessages.at(-1)?.id;
  const chatTyping = Boolean(props.chat && props.pending);
  // Photos the character sent sit in the conversation by the time they were made.
  const timeline = [
    ...conversationMessages.map(message => ({ at: Date.parse(message.created_at), message, photo: undefined })),
    // While earlier messages are still to be loaded, a photo older than the oldest message shown waits for its turn.
    ...(props.photos ?? []).filter(photo => !historyChat || historyState === 'done' || !conversationMessages.length || Date.parse(photo.created_at) >= Date.parse(conversationMessages[0].created_at))
      .map(photo => ({ at: Date.parse(photo.created_at), message: undefined, photo })),
  ].sort((a, b) => a.at - b.at);
  const photoCount = props.photos?.length ?? 0;
  // A message tapped in the member's own chat opens its menu under the bubble: 다시 쓰기, 음성으로 듣기, 되감기 (2026-11-20).
  const actions = historyChat && props.currentUserId ? props.messageActions : undefined;
  const [actionFor, setActionFor] = useState<number | null>(null);
  const [actionBusy, setActionBusy] = useState<LoungeMessageActionKind | null>(null);
  const [actionNote, setActionNote] = useState('');
  const [voiceUsage, setVoiceUsage] = useState<LoungeMessageVoiceUsage | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);
  // A voice's address, kept for the hour it lasts: heard again, it plays at once (a phone plays only within the tap).
  const voiceUrls = useRef(new Map<number, { url: string; at: number }>());
  // 되감기 takes back whole exchanges: the member's message and the reply to it (at most five of them).
  const rewindPoints = useMemo(() => loungeRewindPoints(recordMessages), [recordMessages]);
  // While going back is being confirmed, the messages it would take back are dimmed.
  const [rewindMarked, setRewindMarked] = useState<number | null>(null);
  const lastReply = useMemo(() => loungeLastReplyIds(recordMessages), [recordMessages]);
  const stopVoice = useCallback(() => { player.current?.pause(); player.current = null; setPlaying(null); }, []);
  useEffect(() => stopVoice, [stopVoice]);
  useEffect(() => {
    if (actionFor === null) return;
    const close = (event: PointerEvent) => { if (!(event.target instanceof Element) || !event.target.closest(`[data-message-id="${actionFor}"]`)) setActionFor(null); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setActionFor(null); };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
  }, [actionFor]);
  // A message that is gone (gone back from) has no menu open.
  const menuFor = actionFor !== null && recordMessages.some(message => message.id === actionFor) ? actionFor : null;
  const markedFrom = menuFor !== null && rewindMarked !== null ? rewindMarked : null;
  const marked = (message: LoungeMessage) => markedFrom !== null && message.id >= markedFrom && (message.kind === 'host' || message.kind === 'human');
  const toggleActions = (id: number, host: boolean) => {
    // Selecting words to copy them is not a tap.
    if (window.getSelection?.()?.toString()) return;
    setActionNote(''); setRewindMarked(null);
    setActionFor(open => open === id ? null : id);
    if (host && !voiceUsage) void actions?.usage().then(usage => setVoiceUsage(usage)).catch(() => { /* The line under the button is left out. */ });
  };
  const tapProps = (id: number, host: boolean) => ({
    role: 'button' as const, tabIndex: 0, 'aria-expanded': menuFor === id,
    onClick: () => toggleActions(id, host),
    onKeyDown: (event: ReactKeyboardEvent) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleActions(id, host); } },
  });
  const playVoice = (id: number, url: string) => {
    stopVoice();
    const audio = new Audio(url);
    player.current = audio; setPlaying(id);
    audio.onended = () => { if (player.current === audio) { player.current = null; setPlaying(null); } };
    void audio.play().catch(() => { if (player.current === audio) { player.current = null; setPlaying(null); } setActionNote('소리를 틀지 못했어요. 한 번 더 눌러 주세요.'); });
  };
  const runAction = async (message: LoungeMessage, kind: LoungeMessageActionKind | 'stop') => {
    if (!actions) return;
    if (kind === 'stop') { stopVoice(); return; }
    setActionNote('');
    if (kind === 'voice') {
      const kept = voiceUrls.current.get(message.id);
      if (voiceStillValid(kept)) { playVoice(message.id, kept!.url); return; }
    }
    setActionBusy(kind);
    try {
      if (kind === 'voice') {
        const result = await actions.voice(message.id);
        setVoiceUsage(result.usage);
        voiceUrls.current.set(message.id, voiceKept(result.url));
        playVoice(message.id, result.url);
      } else {
        stopVoice();
        const from = kind === 'regenerate' ? await actions.regenerate(message.id) : await actions.goBack(message.id);
        setHistory(previous => ({ ...previous, list: previous.list.filter(item => item.id < from) }));
        setActionFor(null); setRewindMarked(null);
      }
    } catch (err) { setActionNote(errorText(err)); }
    finally { setActionBusy(null); }
  };
  const tappable = (message: LoungeMessage) => Boolean(actions && (message.kind === 'host' || (actions.rewind && rewindPoints.has(message.id))));
  const actionMenu = (message: LoungeMessage) => actions && menuFor === message.id ? <LoungeMessageActions name={hostCharacter?.name ?? host.name} own={message.kind !== 'host'}
    regenerate={actions.rewind && message.kind === 'host' && lastReply.has(message.id)} voice={message.kind === 'host'} rewindCount={actions.rewind ? rewindPoints.get(message.id)?.count : undefined}
    onConfirming={on => setRewindMarked(on ? rewindPoints.get(message.id)?.from ?? null : null)}
    busy={actionBusy} locked={Boolean(props.pending || props.chatHostText || props.aiSpeaking)} playing={playing === message.id} usage={voiceUsage} note={actionNote}
    onAction={kind => { void runAction(message, kind); }} /> : null;
  // A new message or a reply starting brings the log back to the newest, even if it had been scrolled up.
  const latestKey = `${latestParticipantMessageId}|${latestHost?.id}|${chatTyping}|${photoCount}|${props.photoPending}`;
  useLayoutEffect(() => { followParticipantLog.current = true; }, [latestKey]);
  // Keeps the newest in view: on phones the log stays at its bottom; on desktop the newest bubble is held near the top,
  // and one that grows taller than the space below (a long reply typing out) scrolls on so its last line stays in view.
  const showLatest = useCallback(() => {
    const element = participantLog.current;
    if (!element || !followParticipantLog.current) return;
    if (!spotlightLatest) { element.scrollTop = element.scrollHeight; return; }
    const newest = Array.from(element.querySelectorAll<HTMLElement>('.lounge-host-message, article')).at(-1);
    spotlightAnchor.current = newest ? Math.max(0, newest.offsetTop - element.clientHeight * 0.18, newest.offsetTop + newest.offsetHeight - element.clientHeight + 24) : 0;
    element.scrollTop = spotlightAnchor.current;
  }, [spotlightLatest]);
  useLayoutEffect(showLatest, [latestKey, props.liveHostText, props.chatHostText, showLatest]);
  // While a reply types out the log keeps up with it.
  useEffect(() => {
    const element = participantLog.current;
    if (!element) return;
    const observer = new MutationObserver(showLatest);
    observer.observe(element, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [showLatest]);
  useEffect(() => {
    const strip = participantSeats.current;
    const seat = strip?.querySelector<HTMLElement>('.has-floor');
    if (!strip || !seat) return;
    const viewport = strip.getBoundingClientRect(), profile = seat.getBoundingClientRect();
    if (profile.left < viewport.left || profile.right > viewport.right) {
      strip.scrollTo({ left: strip.scrollLeft + profile.left - viewport.left - (strip.clientWidth - profile.width) / 2, behavior: 'smooth' });
    }
  }, [props.session?.speaker_id, props.session?.state]);
  useEffect(() => {
    const viewport = window.visualViewport, shell = roomElement.current?.closest<HTMLElement>('.lounge-page');
    if (!viewport || !shell) return;
    const fitViewport = () => {
      if (viewport.scale !== 1) { shell.style.removeProperty('--lounge-viewport-height'); return; }
      shell.style.setProperty('--lounge-viewport-height', `${Math.min(window.innerHeight, viewport.height)}px`);
      shell.toggleAttribute('data-keyboard-open', viewport.height < window.innerHeight - 100);
    };
    fitViewport(); viewport.addEventListener('resize', fitViewport);
    return () => { viewport.removeEventListener('resize', fitViewport); shell.style.removeProperty('--lounge-viewport-height'); shell.removeAttribute('data-keyboard-open'); };
  }, []);
  // The record opens at the newest message and follows new ones only while the reader is at the bottom. The room reloads
  // `props.messages` as a new array every few seconds, so the effect watches the last id and the count, not the array itself,
  // and a reader who has scrolled up is left where they are.
  const followJournal = useRef(true);
  const latestMessageId = props.messages.at(-1)?.id, messageCount = props.messages.length;
  useEffect(() => { if (journalOpen) followJournal.current = true; }, [journalOpen]);
  useEffect(() => {
    if (!journalOpen || !followJournal.current) return;
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'auto' });
  }, [latestMessageId, messageCount, journalOpen]);
  useEffect(() => {
    if (!journalOpen) return;
    journalPanel.current?.focus({ preventScroll: true });
  }, [journalOpen]);
  const ended = props.status === 'ended';
  // The lesson stays on the chat screen, so it never mounts LoungeCall. The same keep-alive and wake lock start here
  // while the voice lesson is open, including while LiveKit is still connecting. The lock-screen call display ends
  // with this hold, not at accept.
  const lessonCallHold = Boolean(props.lessonTutor) && !props.chat && !props.preview && !ended;
  useScreenWakeLock(lessonCallHold);
  useEffect(() => {
    if (!lessonCallHold) return;
    void startCallKeepAlive();
    return () => { void stopCallKeepAlive(); incomingCallEnded(); };
  }, [lessonCallHold]);
  const solo = props.capacity === 1;
  // A table in a space: no turn order, no owner. Everyone has the microphone and AI help.
  const space = Boolean(props.topicPicker);
  const hostRole = solo ? 'AI 대화 상대' : 'AI 도우미';
  // In the room the host is called by job and name, like "프라이빗 아트 디렉터 선우령".
  const hostCharacter = getLoungeCharacter(props.hostId), hostTitle = hostCharacter ? `${hostCharacter.job} ${hostCharacter.name}` : host.name;
  const microphoneControl = <button type="button" className={`lounge-mic-button ${props.micOn ? 'on' : ''}`} onClick={props.onMic} aria-pressed={props.micOn} title={restricted ? '발언 제한이 해제되면 마이크를 켤 수 있어요' : props.preview ? '마이크는 실제 방에서 사용할 수 있어요' : undefined} disabled={restricted || props.preview || ended || !props.connected || !props.audioReady}>{props.micOn ? <Mic size={16} /> : <MicOff size={16} />}{props.micOn ? '마이크 끄기' : '마이크 켜기'}</button>;
  // A one-to-one chat needs no voice connection; the voice is turned on from the bottom bar.
  const voiceToggle = solo && !ended && props.onVoiceToggle && <button type="button" className={`lounge-mic-button lounge-voice-toggle ${props.chat ? 'lounge-call-start' : 'on'}`} aria-pressed={!props.chat} onClick={props.onVoiceToggle} disabled={props.voiceBusy || (props.chat && props.voiceLocked)} title={props.chat && props.voiceLocked ? '오늘 통화 시간을 다 썼어요' : props.chat ? '목소리로 대화해요 (음성·전화 모드)' : undefined}>{props.voiceBusy ? <LoaderCircle size={16} className="lounge-spin" /> : props.chat ? <Phone size={16} /> : <MessageCircle size={16} />}{props.chat ? '음성(전화)모드' : '채팅으로 대화'}</button>;
  const needsConnection = !props.preview && !ended && !props.chat && (!props.connected || !props.audioReady || (solo && props.status === 'lobby'));
  const liveSpeakers = ended || props.status === 'lobby' ? [] : props.members.filter(member => props.speakers.includes(member.id));
  const hostSpeaking = props.aiSpeaking && !ended;
  // A reply that takes long says so. The AI can be slow to answer, or still waiting for a pause in the speech, and
  // from the outside both look like a frozen room. A chat shows its typing dots instead, which say the same.
  const [slowReply, setSlowReply] = useState(false);
  useEffect(() => {
    if (!props.pending) { setSlowReply(false); return; }
    const timer = setTimeout(() => setSlowReply(true), 8000);
    return () => clearTimeout(timer);
  }, [props.pending]);
  const lastMessage = props.messages.at(-1);
  const waitingForReply = solo && !ended && props.status === 'active' && !props.pending && !hostSpeaking && lastMessage?.kind === 'human'
    && props.now !== undefined && props.now - Date.parse(lastMessage.created_at) > 15_000;
  const replyDelayed = !props.chat && !ended && !hostSpeaking && (slowReply || waitingForReply);
  const closeJournal = () => { setJournalOpen(false); journalToggle.current?.focus(); };
  const toggleJournal = (button: HTMLButtonElement) => {
    journalToggle.current = button;
    if (journalOpen) closeJournal();
    else setJournalOpen(true);
  };
  const sessionProps = props.session && props.currentUserId && props.onSessionAction ? {
    session: props.session, now: props.now, userId: props.currentUserId,
    names: props.sessionNames ?? Object.fromEntries(props.members.map(member => [member.id, member.name])),
    questions: props.study?.questions, topicBrief: props.topicBrief, isHost: props.isHost,
    blocked: props.pending || props.aiSpeaking || restricted, restricted, onAction: props.onSessionAction,
  } : null;
  const helpDisabled = props.pending || props.aiSpeaking || ended || restricted || (!props.preview && (props.status !== 'active' || (!props.chat && (!props.connected || !props.audioReady))));
  // In a one-to-one chat the message box's send button asks for the next turn when nothing is typed (it took the place of the topic button).
  const composerShown = Boolean(solo && !ended && (!props.preview || props.chat) && props.replySuggest);
  const assistanceControl = props.status !== 'lobby' && (solo && composerShown ? null : solo
    ? <button type="button" className="lounge-ask-button" onClick={() => props.onAsk('topic')} disabled={helpDisabled}><Sparkles size={17} /><span className="lounge-label-full">화제 하나 던져줘</span><span className="lounge-label-short">화제 던지기</span></button>
    : <div className="lounge-help" onKeyDown={event => { if (event.key === 'Escape' && helpOpen) { event.stopPropagation(); setHelpOpen(false); } }}>
      <button type="button" className={`lounge-ask-button ${props.helpRequested ? 'requested' : ''}`} aria-expanded={helpOpen} aria-controls={helpMenuId} onClick={() => setHelpOpen(value => !value)} disabled={helpDisabled && !helpOpen}><Sparkles size={17} />{props.helpRequested ? 'AI 도움 요청됨' : 'AI 도움'}</button>
      {helpOpen && <div className="lounge-help-menu" id={helpMenuId} role="group" aria-label="AI에게 부탁할 도움">
        {loungeHelpOptions.map(option => <button type="button" key={option.kind} disabled={helpDisabled} onClick={() => { setHelpOpen(false); props.onAsk(option.kind); }}><strong>{option.label}</strong><small>{option.description}</small></button>)}
        <p role="status">{props.helpRequested ? '요청했어요. 이야기가 잠깐 멈추면 짧게 도와드릴게요.' : 'AI는 사람들의 대화에 끼어들지 않아요. 필요할 때 불러 주세요.'}</p>
      </div>}
    </div>);
  const safetyNotice = restricted ? <p className="lounge-safety-notice" role="status">대화 보호를 위해 잠시 발언이 제한됐어요. 약 {Math.max(1, Math.ceil((Date.parse(ownSafety!.restrictedUntil!) - (props.now ?? 0)) / 1000))}초 뒤 다시 말할 수 있어요. 다른 분의 이야기는 계속 들을 수 있어요. 오판이라고 생각되면 방장에게 해제를 요청해 주세요.</p> : Boolean(ownSafety?.warnings) && <p className="lounge-safety-notice" role="status">{ownSafety?.warnings === 1 ? '인신공격 1차 경고: 2차 인신공격부터 발언권이 제한됩니다.' : '추가 인신공격이 감지되면 발언권이 다시 제한됩니다.'} 수위가 심한 발언은 경고 없이 즉시 제한됩니다. 서로 존중하며 이야기해 주세요.</p>;
  const scene = props.sceneBlank ? loungeBlankScene : { accent: theme.accent, surface: theme.surface, image: `url('${props.sceneImage || theme.image}')` };
  const roomStyle = { '--lounge-accent': scene.accent, '--lounge-surface': scene.surface, '--lounge-scene-image': scene.image } as CSSProperties;
  // One to one in voice is a phone call UI — except English lessons: keep LiveKit voice but show the chat transcript
  // and lesson cards so the member can follow the class text while speaking.
  if (solo && !space && !props.chat && !ended && !sessionProps && !props.lessonTutor) {
    const options = <>
      {props.onModelChange && <LoungeModelPicker value={props.chatModel ?? loungeDefaultChatModelId} disabled={Boolean(props.modelBusy || props.pending)} onChange={props.onModelChange} models={props.chatModels} />}
      {props.onSpeechEngineChange && <LoungeSpeechPicker value={props.speechEngine ?? 'openai'} usage={props.speechUsage} disabled={Boolean(props.pending || props.aiSpeaking)} onChange={props.onSpeechEngineChange} />}
    </>;
    return <main className="lounge-room-main lounge-one-to-one lounge-call" data-theme={theme.id} style={roomStyle} ref={roomElement}>
      {props.preview && <div className="lounge-preview-notice"><Sparkles size={17} /><span>실제 AI 연결 없이 통화 화면을 둘러보는 미리보기예요.</span><Link to="/">실제 방 만들기 <ArrowRight size={14} /></Link></div>}
      <LoungeCall hostId={props.hostId} name={hostCharacter?.name ?? host.name} job={hostCharacter?.job} place={props.scenario?.title ?? props.place ?? theme.name} remaining={props.remaining}
        preview={props.preview} usage={props.callUsage} ringing={props.ringing} lobby={props.status === 'lobby'} connecting={props.connecting} connected={props.connected} audioReady={props.audioReady} starting={props.starting} needsConnection={needsConnection}
        hostSpeaking={hostSpeaking} userSpeaking={liveSpeakers.some(member => member.id === props.currentUserId)}
        pending={props.pending} replyDelayed={replyDelayed}
        options={props.onModelChange || props.onSpeechEngineChange ? options : undefined} notice={safetyNotice || undefined} error={props.error || sendError || undefined}
        onConnect={props.onConnect} onHangUp={props.onVoiceToggle ?? props.onLeave} />
    </main>;
  }
  const chatSettingsMenu = props.settingsItems ? <LoungeChatSettings items={[{ key: 'journal', icon: <MessageCircle size={16} />, label: '대화 기록', onSelect: () => { journalToggle.current = document.querySelector<HTMLButtonElement>('.lounge-chat-settings-toggle'); setJournalOpen(true); } }, ...props.settingsItems, ...(solo && !props.preview && props.currentUserId && latestHost ? [{ key: 'report', icon: <Flag size={16} />, label: '답변 신고', hint: '마지막 답변이 문제라면 알려 주세요', onSelect: () => setReporting({ id: latestHost.id, text: latestHost.text }) }] : [])]}>{props.settingsChoices}</LoungeChatSettings> : null;
  return <main className={`lounge-room-main ${solo && !space ? 'lounge-one-to-one' : ''}`} data-theme={theme.id} style={roomStyle} ref={roomElement}>
    {safetyNotice}
    {props.preview && <div className="lounge-preview-notice"><Sparkles size={17} /><span>실제 참가자·AI 연결 없이 분위기를 둘러보는 화면이에요. 손들기와 대화 순서도 미리 살펴보세요.</span><Link to="/">실제 방 만들기 <ArrowRight size={14} /></Link></div>}
    <div className="lounge-conversation-layout"><section className="lounge-stage" aria-label="풍경 위에서 함께하는 대화">
      <div className={`lounge-scene scene-${props.capacity}`}>
        <div className="lounge-scene-heading">
          {/* One to one the story moves between places and characters, so the top keeps only the buttons. */}
          <div className="lounge-room-topline">{solo && !space ? <h1 className="lounge-visually-hidden">{koreanWith(hostTitle)}의 대화</h1> : <div><span className={`lounge-room-status ${props.preview ? 'preview' : ''}`}><span />{props.preview ? '화면 미리보기' : ended ? '오늘의 대화 끝' : props.status === 'lobby' ? '친구를 기다리는 중' : '우리 지금 이야기 중'}</span><h1>{props.place ?? theme.name}</h1></div>}<div className="lounge-room-top-actions">{!(solo && !space && props.chat) && <span><Coffee size={16} /> {props.remaining}</span>}
            {props.settingsItems ? null : props.backgroundPicker}
            {needsConnection && <button type="button" className="lounge-connect-button" onClick={props.onConnect} disabled={props.connecting || (props.connected && props.audioReady && props.starting)}>{props.connecting || props.starting ? <LoaderCircle size={14} className="lounge-spin" /> : <Headphones size={14} />}{props.connecting ? '연결 중…' : !props.connected ? '연결 재시도' : !props.audioReady ? '소리 켜기' : props.starting ? '준비 중…' : '대화 다시 시작'}</button>}
            {props.status === 'lobby' && props.isHost && !solo && <button type="button" className="lounge-start-button" onClick={props.onStart} disabled={props.starting || props.members.length < loungeMinimumParticipants(props.capacity) || !props.connected || !props.audioReady}>{props.starting ? <LoaderCircle size={14} className="lounge-spin" /> : <Play size={14} />}함께 시작하기</button>}
            {!props.settingsItems && <button type="button" ref={journalToggle} className="lounge-journal-toggle" aria-expanded={journalOpen} aria-controls={journalId} onClick={event => toggleJournal(event.currentTarget)}><MessageCircle size={16} /> 대화 기록</button>}{props.settingsItems && props.backgroundPicker}{props.inviteUrl && !solo && <button type="button" onClick={() => { void navigator.clipboard.writeText(props.inviteUrl!).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 2000); }).catch(() => setSendError('주소창의 링크를 복사해 친구에게 보내 주세요.')); }}><Copy size={16} />{copied ? '복사했어요!' : '친구 초대'}</button>}{chatSettingsMenu}<button type="button" onClick={props.onLeave}><X size={18} /> 나가기</button></div></div>
          {!(solo && !space) && <div className="lounge-table-topic"><span>{props.topicPicker ? '지금 이야기' : '오늘의 이야기'}</span><h2>{props.topicPicker ? props.topicPicker.topic ?? '주제 없이 자유롭게' : props.topic}</h2></div>}
        </div>
        <div className="lounge-conversation-space">
          <div className="lounge-host-column">
            <div className={`lounge-moderator ${hostSpeaking ? 'speaking' : ''}`}><span className="lounge-moderator-avatar"><LoungeHostPortrait hostId={props.hostId} /><b>AI</b></span><div className="lounge-moderator-info"><h2>{hostTitle}</h2><span className="lounge-moderator-caption">{hostSpeaking ? solo ? '대화 상대 · 이야기하는 중' : 'AI 도우미 · 이야기하는 중' : replyDelayed ? solo ? '대화 상대 · 답변이 늦어지고 있어요' : 'AI 도우미 · 답변이 늦어지고 있어요' : props.pending ? solo ? '대화 상대 · 생각하는 중…' : 'AI 도우미 · 생각하는 중…' : solo ? '대화 상대 · 편하게 이야기해요' : 'AI 도우미 · 필요할 때 불러 주세요'}</span>{!solo && props.relationship && <LoungeRelationship view={props.relationship} change={props.relationshipChange} />}</div><VoiceWave active={hostSpeaking} /></div>

            {replyDelayed && <p className="lounge-slow-note" role="status"><LoaderCircle size={14} className="lounge-spin" />응답이 평소보다 늦어지고 있어요. 곧 이어갈게요. 계속 멈춰 있으면 한 번 더 말씀해 주세요.</p>}
            {solo && !space && <LoungePortraitResizer room={roomElement} />}
          </div>
          <div className="lounge-place-view" aria-hidden="true"><div className="lounge-scene-intro"><span>{theme.tag}</span><p>{theme.caption}</p><div className="lounge-stage-label"><Headphones size={15} /> 함께 머무는 대화석 <span>{solo ? 'AI와 1:1' : `${props.members.length} / ${props.capacity}명`}</span></div></div></div>
          <aside className="lounge-participant-panel" aria-label="함께하는 참가자">
            <div className="lounge-participant-roster">
            <div className="lounge-participant-heading"><Users size={15} /><span>함께하는 사람들</span><b>{props.members.length} / {props.capacity}</b></div>
            <div className={`lounge-seats seats-${props.capacity}`} ref={participantSeats}>{Array.from({ length: props.capacity }, (_, index) => {
          const member = props.members[index];
          const speaking = Boolean(member && liveSpeakers.some(speaker => speaker.id === member.id));
          const hasFloor = Boolean(member && !ended && props.session?.state !== 'finished' && !isLoungeFreeStage(props.session) && member.id === props.session?.speaker_id);
          const mine = member?.id === props.currentUserId;
          return <div key={member?.id ?? index} className={`lounge-seat ${member ? 'occupied' : 'empty'} ${speaking ? 'speaking' : ''} ${hasFloor ? 'has-floor' : ''} ${mine ? 'self' : ''}`}>
            <span className="lounge-seat-avatar" {...(member && props.roomId && !props.preview ? { role: 'button', tabIndex: 0, title: `${member.name}님 프로필 보기`, 'aria-label': `${member.name}님 프로필 보기`,
              onClick: () => setProfileFor({ id: member.id, name: member.name, avatarUrl: member.avatarUrl }),
              onKeyDown: (event: ReactKeyboardEvent) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setProfileFor({ id: member.id, name: member.name, avatarUrl: member.avatarUrl }); } } } : {})}>{member ? <LoungePortrait index={member.avatarIndex} url={member.avatarUrl} name={member.name} /> : <Users size={25} />}{member && <i>{member.muted ? <MicOff size={13} /> : <Mic size={13} />}</i>}</span>
            <strong>{member?.name ?? '빈 자리'}{mine && <b>나</b>}</strong>
            {hasFloor && <span className="lounge-seat-turn">{mine ? '지금 내 차례' : '지금 발언 차례'}</span>}
            <span className="lounge-seat-speaking"><VoiceWave active={speaking} />{Date.parse(member?.restrictedUntil ?? '') > (props.now ?? 0) ? '잠시 발언 제한 중' : speaking ? '지금 이야기 중' : member ? member.muted ? '듣고 있어요' : '함께하는 중' : '초대 링크로 함께해요'}</span>
            {member && props.isHost && Date.parse(member.restrictedUntil ?? '') > (props.now ?? 0) && props.onReleaseRestriction && <button type="button" className="lounge-release-restriction" onClick={() => { void props.onReleaseRestriction!(member.id).catch(err => setSendError(errorText(err))); }}>발언 제한 해제</button>}
          </div>;
        })}</div>
            {sessionProps && <LoungeSessionPanel {...sessionProps} mode="status" />}
            {props.preview && <button type="button" className="lounge-demo-toggle" onClick={props.onDemoToggle} aria-label={props.demoPlaying ? '발언 효과 미리보기 일시정지' : '발언 효과 미리보기 재생'}>{props.demoPlaying ? <Pause size={13} /> : <Play size={13} />} 발언 효과 예시</button>}
            </div>
            <section className="lounge-participant-speech" aria-label="참가자들의 발언">
              <h2><MessageCircle size={14} />나누는 이야기</h2>
              {/* One to one, the relationship is a status card over the conversation; the chat's settings are at the top, beside 나가기. */}
              {solo && props.relationship && <div className="lounge-relationship-row"><LoungeRelationship view={props.relationship} change={props.relationshipChange} /></div>}
              <div className={`lounge-participant-log ${spotlightLatest ? 'spotlight' : ''}`} ref={participantLog} role="log" aria-label="라운지 대화" onScroll={event => { const element = event.currentTarget; followParticipantLog.current = spotlightLatest ? element.scrollTop >= spotlightAnchor.current - 24 : element.scrollHeight - element.scrollTop - element.clientHeight < 48; if (element.scrollTop < 120) loadMoreHistory(); }}>
                {historyChat && historyState !== 'done' && <button type="button" className="lounge-history-more" disabled={historyState === 'loading'} onClick={loadMoreHistory}>{historyState === 'loading' ? '이전 대화를 불러오는 중…' : '이전 대화 더 보기'}</button>}
                {props.storyProgress}
                {props.scenario && historyState === 'done' && conversationMessages.length <= loungePrologueMaxMessages && <div className="lounge-prologue" role="note" aria-label="이야기의 시작"><span>프롤로그 · {props.scenario.title}</span>{storyPageParagraphs(personalizeLoungeStory(props.scenario.prologue, (props.members.find(member => member.id === props.currentUserId)?.name))).map((paragraph, index) => <p key={index}>{paragraph.text}</p>)}<small>{personalizeLoungeStory('당신의 역할', (props.members.find(member => member.id === props.currentUserId)?.name))} · {personalizeLoungeStory(props.scenario.user_role, (props.members.find(member => member.id === props.currentUserId)?.name))}</small></div>}
                {!props.scenario && (props.status === 'lobby' || !conversationMessages.length) && <div className="lounge-host-message"><strong>{hostTitle} <span>{hostRole}</span></strong><div className="lounge-host-bubble">{props.status === 'lobby' ? solo ? props.chat ? '오늘은 둘이 편하게 이야기해요. 곧 먼저 인사할게요.' : '오늘은 둘이 편하게 이야기해요. 음성과 마이크를 준비하고 있어요.' : '친구에게 초대 링크를 보내 주세요. 두 명 이상 음성으로 연결되면 가볍게 인사부터 나눠요.' : host.greeting}</div></div>}
                <div className="lounge-guidance">{props.topicBrief && <LoungeTopicDescription brief={props.topicBrief} />}{props.study && <LoungeStudyNotes study={props.study} />}
            {sessionProps && <LoungeSessionPanel {...sessionProps} mode="context" />}</div>
                {timeline.map(({ message, photo }) => photo ? <div key={`photo-${photo.id}`} className="lounge-host-message lounge-photo-message"><strong>{hostTitle} <span>{hostRole}</span></strong><a className="lounge-photo" href={photo.url} target="_blank" rel="noopener noreferrer"><img src={photo.url} alt={`${koreanSubject(hostTitle)} 보낸 사진${photo.caption ? `: ${photo.caption}` : ''}`} loading="lazy" /></a>{photo.caption && <div className="lounge-host-bubble">{photo.caption}</div>}</div> : !message ? null : message.kind === 'host' ? <div key={message.id} className={`lounge-host-message${marked(message) ? ' lounge-rewind-marked' : ''}`} data-message-id={message.id}><strong>{hostTitle} <span>{hostRole}</span></strong><div className={`lounge-host-bubble${tappable(message) ? ' lounge-tappable' : ''}`} {...(tappable(message) ? tapProps(message.id, true) : {})}>{props.chat && message.id === latestHost?.id ? <LoungeTypewriterText text={message.text} innerVoice={props.innerVoice !== false} /> : <LoungeMessageText text={message.text} host innerVoice={props.innerVoice !== false} />}</div>{actionMenu(message)}</div> : <article key={message.id} className={`${message.user_id === props.currentUserId ? 'self' : ''}${marked(message) ? ' lounge-rewind-marked' : ''}`} data-message-id={message.id}><strong>{message.user_id === props.currentUserId ? '나' : message.nickname}</strong><p className={tappable(message) ? 'lounge-tappable' : undefined} {...(tappable(message) ? tapProps(message.id, false) : {})}><LoungeMessageText text={message.text} /></p>{props.classKind && message.user_id === props.currentUserId && <LoungeClassCritique text={message.text} kind={props.classKind} storyState={props.lessonState} />}{props.lessonTutor && lessonRoom.book && message.user_id === props.currentUserId && <LoungeLessonFeedback text={message.text} attempts={lessonRoom.attempts} level={lessonRoom.book.level} />}{actionMenu(message)}</article>)}
                {props.aiSpeaking && props.liveHostText && props.liveHostText !== latestHost?.text && <div className="lounge-host-message"><strong>{hostTitle} <span>{hostRole}</span></strong><div className="lounge-host-bubble"><LoungeMessageText text={props.liveHostText} host innerVoice={props.innerVoice !== false} /></div></div>}
                {props.chat && props.chatHostText && props.chatHostText !== latestHost?.text && <div className="lounge-host-message"><strong>{hostTitle} <span>{hostRole}</span></strong><div className="lounge-host-bubble"><LoungeTypewriterText text={props.chatHostText} fromStart /></div></div>}
                {props.photoPending && !ended && <div className="lounge-host-message" role="status"><strong>{hostTitle} <span>{hostRole}</span></strong><div className="lounge-host-bubble lounge-photo-pending"><Camera size={15} /> 사진을 고르는 중…</div></div>}
                {props.chat && props.pending && !props.chatHostText && !ended && <div className="lounge-host-message" role="status"><strong>{hostTitle} <span>{hostRole}</span></strong><div className="lounge-host-bubble"><span className="lounge-typing-dots" aria-label="답장을 쓰는 중"><i /><i /><i /></span></div></div>}
                {ended && <p className="lounge-participant-empty">함께 이야기해 줘서 고마워요. 오늘 남은 시간도 편안하길 바라요.</p>}
                {!participantMessages.length && !ended && <p className="lounge-participant-empty">이야기한 내용이 여기에 남아요.</p>}
              </div>
            </section>
        <div className="lounge-participant-controls">
          {solo && !ended && !props.preview && props.replySuggest && <LoungeReplyPanel state={reply} logRef={participantLog} followRef={followParticipantLog} />}
          {solo && !ended && !props.preview && props.consult && props.messages.at(-1)?.kind === 'host' && <LoungeConsultShown consult={props.consult} />}
          {solo && !ended && !props.preview && props.replySuggest && props.consult && loungeConsultPickCount(props.consult) > 0 && props.messages.at(-1)?.kind === 'host' && <LoungeTarotPicker dealKey={`${props.consult.turn}-${props.consult.deck?.[0]}`} count={loungeConsultPickCount(props.consult)} send={props.replySuggest.send} disabled={props.pending || props.aiSpeaking || restricted || props.status !== 'active'} />}
          {solo && !ended && !props.preview && props.replySuggest && props.storyChoice && !reply.replies && props.messages.at(-1)?.kind === 'host' && <LoungeStoryChoicePanel choice={props.storyChoice} send={props.replySuggest.send} disabled={props.pending || props.aiSpeaking || restricted || props.status !== 'active'} logRef={participantLog} followRef={followParticipantLog} />}
          {solo && !ended && !props.preview && props.replySuggest && props.consult && <LoungeHongsilBar key={props.consult.turn} birth={props.consult.birth} hint={Boolean(props.consult.hint) && props.messages.at(-1)?.kind === 'host'} send={props.replySuggest.send} disabled={props.pending || props.aiSpeaking || restricted || props.status !== 'active'} />}
          {solo && !ended && !props.preview && props.classKind && props.roomId && <LoungeClassBar kind={props.classKind} trip={props.classTrip} roomId={props.roomId} storyState={props.lessonState} send={props.replySuggest?.send} disabled={props.pending || props.aiSpeaking || restricted || props.status !== 'active'} />}
          {solo && !ended && !props.preview && props.trainingKind && props.roomId && <LoungeTrainingBar kind={props.trainingKind} roomId={props.roomId} storyState={props.lessonState} send={props.replySuggest?.send} disabled={props.pending || props.aiSpeaking || restricted || props.status !== 'active'} />}
          {solo && !ended && !props.preview && props.lessonTutor && props.lessonRoomId && <LoungeLessonBar tutorName={props.lessonTutor} tutorId={props.hostId} roomId={props.lessonRoomId} lesson={lessonRoom} storyState={props.lessonState} send={props.replySuggest?.send} disabled={props.pending || props.aiSpeaking || restricted || props.status !== 'active'} />}
          {solo && !ended && (!props.preview || props.chat) && props.replySuggest && <LoungeChatComposer onSend={props.replySuggest.send} onDictate={props.roomId ? audio => dictateLoungeAudio(props.roomId!, audio, Boolean(props.lessonTutor)) : undefined} onNext={() => props.onAsk('topic')} nextDisabled={helpDisabled} disabled={props.pending || props.aiSpeaking || restricted || props.status !== 'active'} placeholder={props.chat ? '메시지 입력' : '말하거나 글로 입력해요'} />}
          <div className="lounge-voice-controls"><div className="lounge-room-controls">
            {!sessionProps && !ended && props.topicPicker && <LoungeTopicPicker {...props.topicPicker} disabled={props.topicPicker.disabled || restricted} />}
            {!sessionProps && ((solo && !props.chat) || ended || space) && microphoneControl}
            {!sessionProps && voiceToggle}
            {!sessionProps && solo && !ended && props.onModelChange && <LoungeModelPicker value={props.chatModel ?? loungeDefaultChatModelId} disabled={Boolean(props.modelBusy || props.pending)} onChange={props.onModelChange} models={props.chatModels} />}
            {!sessionProps && solo && !ended && !props.chat && props.onSpeechEngineChange && <LoungeSpeechPicker value={props.speechEngine ?? 'openai'} usage={props.speechUsage} disabled={Boolean(props.pending || props.aiSpeaking)} onChange={props.onSpeechEngineChange} />}
            {!sessionProps && solo && props.chat && !ended && props.onPhotoRequest && <button type="button" className="lounge-ask-button lounge-photo-button" onClick={props.onPhotoRequest} disabled={props.photoPending || props.pending || restricted || props.photosLeft === 0} title={props.photosLeft === 0 ? '오늘 받을 수 있는 사진을 모두 받았어요' : undefined}>{props.photoPending ? <LoaderCircle size={17} className="lounge-spin" /> : <Camera size={17} />}<span className="lounge-label-full">지금 모습 보여줘</span><span className="lounge-label-short">사진</span>{typeof props.photosLeft === 'number' && <small><span className="lounge-label-full">오늘 </span>{props.photosLeft}장</small>}</button>}
        {!sessionProps && assistanceControl}
            {!sessionProps && solo && !ended && !props.preview && props.replySuggest && <LoungeReplyButton state={reply} />}
        </div>{sessionProps ? <LoungeSessionPanel {...sessionProps} mode="controls" microphoneControl={microphoneControl} assistanceControl={assistanceControl} /> : !solo && !ended && !space && <section className="lounge-session-waiting" aria-label="대화 순서와 손들기"><p className="lounge-session-current" role="status">{props.status === 'lobby' ? '대화 시작을 기다리고 있어요' : props.guidedSession ? '발언 순서를 불러오는 중이에요' : '현재는 자유 대화 중이에요'}</p><div className="lounge-session-actions">{microphoneControl}<button type="button" disabled title="순서 대화가 시작되면 사용할 수 있어요"><Hand size={16} />손들기</button></div><p className="lounge-waiting-summary">{props.status === 'lobby' ? '시작하면 내 차례와 발언 대기 명단이 여기에 보여요.' : props.guidedSession ? '순서가 준비되면 손들기와 발언 대기를 사용할 수 있어요.' : '순서 진행이 적용된 새 대화방에서 손들기와 발언 대기를 사용할 수 있어요.'}</p></section>}<div className="lounge-stage-note">{solo ? '편하게 이야기해 주세요.' : '같은 취향도, 다른 생각도 좋아요. AI는 끼어들지 않으니 서로 편하게 말을 건네세요.'}</div></div>
        </div>
          </aside>
        </div>
        {(props.error || sendError) && <p className="lounge-error" role="alert">{props.error || sendError}</p>}
        {reporting && <LoungeReportDialog messageId={reporting.id} excerpt={splitLoungeInnerVoice(reporting.text).reply.trim().slice(0, 140)} onClose={() => setReporting(null)} />}
    {ended && <div className="lounge-ended"><Coffee size={24} /><span>오늘의 대화가 끝났어요. 다음에 또 만나요.</span>{props.socialMember && props.roomId && props.capacity > 1 && <button type="button" onClick={() => setAfterTalkOpen(true)}><Heart size={15} /> 함께한 사람</button>}{solo && !space ? <Link to="/lounge/chats">채팅 목록에서 이어가기 <ArrowRight size={16} /></Link> : <Link to="/">새로운 대화방 <ArrowRight size={16} /></Link>}</div>}
    {ended && afterTalkOpen && props.socialMember && props.roomId && props.capacity > 1 && !props.preview && <LoungeAfterTalk roomId={props.roomId} onDone={() => setAfterTalkOpen(false)} />}
    {profileFor && props.roomId && <LoungeProfileCard userId={profileFor.id} roomId={props.roomId} fallbackName={profileFor.name} fallbackAvatarUrl={profileFor.avatarUrl} viewerIsMember={Boolean(props.socialMember)} onClose={() => setProfileFor(null)} />}
      </div>
    </section><aside className="lounge-chat-panel" ref={journalPanel} id={journalId} tabIndex={-1} hidden={!journalOpen} aria-label="대화 기록" onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); closeJournal(); } }}><div className="lounge-chat-heading"><MessageCircle size={19} /><h2>우리의 대화</h2><span>{props.preview ? 'PREVIEW' : 'LIVE'}</span><button type="button" className="lounge-journal-close" onClick={closeJournal} aria-label="대화 기록 접기"><X size={18} /></button></div><p className="lounge-chat-intro">목소리에 담긴 생각, 천천히 알아가는 우리.</p><div className="lounge-chat-log" ref={log} role="log" aria-label="대화 내용" onScroll={event => { const element = event.currentTarget; followJournal.current = element.scrollHeight - element.scrollTop - element.clientHeight < 48; }}>{props.messages.length === 0 && <div className="lounge-chat-empty"><Coffee size={32} /><p>아직은 고요한 대화방.<br />첫 이야기를 기다리고 있어요.</p></div>}{props.messages.map(message => <article key={message.id} className={message.kind === 'host' ? 'host' : ''}><span className="lounge-chat-avatar">{message.kind === 'host' ? <LoungeHostPortrait hostId={props.hostId} /> : <LoungePortrait index={props.members.find(member => member.id === message.user_id)?.avatarIndex} url={props.members.find(member => member.id === message.user_id)?.avatarUrl} name={message.nickname} />}</span><div><strong>{message.kind === 'host' ? hostTitle : message.nickname}{message.kind === 'host' && <b>{hostRole}</b>}</strong><p><LoungeMessageText text={message.text} host={message.kind === 'host'} innerVoice={props.innerVoice !== false} /></p></div></article>)}</div><p className="lounge-chat-privacy">음성은 AI 진행을 위해 글로 전사됩니다.<br />원본 음성은 저장하지 않아요.</p></aside></div>
  </main>;
}

/** The example events behind the preview's replies, in turn: warm ones, and now and then one that costs something. */
const previewRelationshipEvents: RelationshipEventType[][] = [['SHARES_FEELING'], ['MAKES_WITTY_RESPONSE', 'SHOWS_CARE'], ['FLIRTS_PLAYFULLY'], ['REPEATS_SELF'], ['REMEMBERS_DETAIL']];

/** The preview's example of what a character remembers, with the character's real stages for the timeline. */
function loungePreviewMemoryBook(stages: string[]): LoungeMemoryBook {
  const at = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
  return {
    limit: 40,
    memories: [
      { id: 'p1', kind: 'open_thread', summary: '다음 주에 이직 면접을 본다', follow_up: '면접은 어떻게 됐는지', importance: 0.9, created_at: at(3), updated_at: at(3) },
      { id: 'p2', kind: 'preference', summary: '매운 음식을 좋아하고, 마라탕은 2단계면 충분하다', follow_up: null, importance: 0.7, created_at: at(6), updated_at: at(5) },
      { id: 'p3', kind: 'event', summary: '지난 주말 혼자 강릉으로 바다를 보러 갔다', follow_up: null, importance: 0.6, created_at: at(8), updated_at: at(8) },
    ],
    relationship: { stage: stages[1] ?? stages[0], started_at: at(12), turn_count: 64, last_at: at(0), events: [
      { type: 'SHARES_FEELING', summary: '처음 만난 날 긴장했다고 솔직하게 말함', at: at(12), importance: 0.8, turn: 4 },
      { type: 'REMEMBERS_DETAIL', summary: '그가 끓인다던 수프 이야기를 기억해 물어봄', at: at(5), importance: 0.7, turn: 31 },
    ] },
    milestones: [{ from: null, to: stages[0], at: at(12) }, ...(stages[1] ? [{ from: stages[0], to: stages[1], at: at(4) }] : [])],
  };
}

function LoungePreview() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const host = getLoungeHost(params.get('host') ?? 'jaeseok');
  const topic = params.get('topic')?.slice(0, 160) || loungeTopics[0].question;
  const capacity = Math.min(6, Math.max(1, Math.trunc(Number(params.get('capacity'))) || 4));
  const opening = capacity === 1
    ? `반가워요. “${topic}” 하면 가장 먼저 어떤 생각이 떠올라요?`
    : `반가워요. 오늘은 “${topic}” 이야기를 나눠요. 먼저 불리고 싶은 이름과 이 이야기에 끌린 이유를 한마디씩 들려주세요. 어려우면 패스해도 괜찮아요.`;
  const [messages, setMessages] = useState<LoungeMessage[]>(() => [
    { id: 1, room_id: 'preview', user_id: null, nickname: host.name, kind: 'host', text: opening, created_at: new Date().toISOString() },
    ...(capacity > 1 ? [{ id: 2, room_id: 'preview', user_id: 'demo-soyeon', nickname: '소연 · 예시', kind: 'human' as const, text: '같은 경험도 누구와 함께하느냐에 따라 다르게 남더라고요.', created_at: new Date().toISOString() }] : []),
    ...(capacity > 2 ? [{ id: 3, room_id: 'preview', user_id: 'demo-jiwoo', nickname: '지우 · 예시', kind: 'human' as const, text: '맞아요. 전 이렇게 같이 이야기하는 시간이 더 좋아요.', created_at: new Date().toISOString() }] : []),
  ]);
  const [pending, setPending] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The speaking demo would keep a one-to-one chat busy, so it starts paused there.
  const [demoPlaying, setDemoPlaying] = useState(capacity !== 1);
  const [previewVoice, setPreviewVoice] = useState(false);
  const [previewModel, setPreviewModel] = useState<string>(loungeDefaultChatModelId);
  const previewSpeech = loungeDefaultSpeechEngine(host.id);
  const [demoTurn, setDemoTurn] = useState(0);
  // One to one, the status card runs on the character's real relationship rules with example events: each example reply
  // shows what the message changed, and the third one moves up a stage.
  const relationshipConfig = capacity === 1 ? getRelationshipConfig(host.id) : undefined;
  const previewRecord = useRef(relationshipConfig ? createRelationship(relationshipConfig) : null);
  const previewTurns = useRef(0);
  const [previewRelationship, setPreviewRelationship] = useState(() => relationshipConfig && previewRecord.current ? describeRelationship(previewRecord.current, relationshipConfig) : null);
  const [previewChange, setPreviewChange] = useState<LoungeRelationshipChange | null>(null);
  const previewRelationshipTurn = () => {
    if (!relationshipConfig || !previewRecord.current) return;
    const sample = previewRelationshipEvents[previewTurns.current++ % previewRelationshipEvents.length];
    const turn = processTurn({ record: previewRecord.current, config: relationshipConfig, mood: initialMood(relationshipConfig), events: sample.map(type => ({ type, confidence: 0.9 })), hasUserTurn: true, now: new Date() });
    let record = turn.record, change = describeTurnChange(turn.log, relationshipConfig);
    const stages = relationshipConfig.stages.filter(stage => stage.enabled !== false), next = stages[stages.findIndex(stage => stage.id === record.stage) + 1];
    if (previewTurns.current === 3 && next) { record = { ...record, stage: next.id }; change = { ...change, stage: 'promoted' }; }
    previewRecord.current = record;
    setPreviewRelationship(describeRelationship(record, relationshipConfig));
    setPreviewChange({ ...change, id: Date.now() });
  };
  const avatarIndex = 0;
  const demoMembers = [{ id: 'me', name: '나 · 미리보기', muted: false, avatarIndex }, { id: 'demo-soyeon', name: '소연 · 예시', muted: false, avatarIndex: 1 }, { id: 'demo-jiwoo', name: '지우 · 예시', muted: false, avatarIndex: 2 }].slice(0, Math.min(capacity, 3));
  const [session, setSession] = useState<LoungeSession | null>(() => capacity === 1 ? null : {
    room_id: 'preview', stage: 0, state: 'ready', speaker_id: 'me', turn_id: 'preview-first', turn_kind: 'basic',
    round_order: demoMembers.map(member => member.id), completed: [], hand_queue: [], started_at: new Date().toISOString(),
    stage_started_at: new Date().toISOString(), turn_started_at: null, spoken_seconds: 0, nudged: false, announced_turn: null,
    between_since: null, updated_at: new Date().toISOString(),
  });
  const previewSessionAction = async (action: LoungeSessionAction) => {
    setSession(previous => {
      if (!previous || previous.state === 'finished') return previous;
      const next = { ...previous, completed: [...previous.completed], hand_queue: [...previous.hand_queue] };
      if (action === 'raise') { if (!next.hand_queue.includes('me')) next.hand_queue.push('me'); return next; }
      if (action === 'lower') { next.hand_queue = next.hand_queue.filter(id => id !== 'me'); return next; }
      if (next.state === 'free') {
        // Topic cards change on screen only; the closing round starts when the host decides.
        if (action === 'next_stage' && next.stage < 4) return { ...next, stage: next.stage + 1 };
        if (action !== 'next_stage' && action !== 'wrap_up') return next;
        return { ...next, stage: 5, state: 'ready', completed: [], hand_queue: [], speaker_id: next.round_order[0] ?? 'me', turn_kind: 'basic', turn_id: crypto.randomUUID() };
      }
      if (action === 'begin') return { ...next, state: 'speaking' };
      if (action === 'pass' && next.speaker_id !== 'me') return { ...next, completed: [...next.completed, 'me'], hand_queue: next.hand_queue.filter(id => id !== 'me') };
      if (['done', 'pass', 'yield'].includes(action)) {
        if (next.turn_kind === 'basic' && next.speaker_id && !next.completed.includes(next.speaker_id)) next.completed.push(next.speaker_id);
        next.speaker_id = null;
      }
      if (action === 'next_stage') {
        if (next.stage === 5) return { ...next, state: 'finished' };
        next.stage++; next.completed = [];
        if (next.round_order.length) next.round_order = [...next.round_order.slice(1), next.round_order[0]];
        next.hand_queue = [];
        next.state = 'between';
      }
      if (!next.round_order.length) next.round_order = demoMembers.map(member => member.id);
      const basic = next.round_order.find(id => !next.completed.includes(id));
      if (next.stage === 1 && next.round_order.length < 3 && !next.completed.length) return { ...next, state: 'free', speaker_id: null, turn_id: crypto.randomUUID(), free_started_at: new Date().toISOString() };
      if (!basic && next.stage >= 1 && next.stage <= 4) return { ...next, state: 'free', speaker_id: null, turn_id: crypto.randomUUID(), free_started_at: new Date().toISOString() };
      next.speaker_id = basic || next.hand_queue.shift() || null;
      next.turn_kind = basic ? 'basic' : 'extra'; next.state = next.speaker_id ? 'ready' : 'between';
      next.turn_id = crypto.randomUUID(); return next;
    });
  };
  useEffect(() => {
    if (!demoPlaying) return;
    const interval = setInterval(() => setDemoTurn(value => (value + 1) % (demoMembers.length + 2)), 2800);
    return () => clearInterval(interval);
  }, [demoPlaying, demoMembers.length]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const reply = (text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setPending(true);
    timer.current = setTimeout(() => { setMessages(previous => [...previous, { id: Date.now(), room_id: 'preview', user_id: null, nickname: host.name, kind: 'host', text: previewHostReply(host.id, text, capacity === 1), created_at: new Date().toISOString() }]); setPending(false); previewRelationshipTurn(); }, 650);
  };
  // One-to-one is a chat: what is typed goes in as the visitor's words and gets an example reply.
  const previewChat = capacity === 1 ? {
    suggest: async () => [] as string[],
    send: async (text: string) => { setMessages(previous => [...previous, { id: Date.now(), room_id: 'preview', user_id: 'me', nickname: '나 · 미리보기', kind: 'human', text, created_at: new Date().toISOString() }]); reply(text); },
  } : undefined;
  // The background sheet works in the preview too, on this page only; an image from a description needs a real room.
  const [previewBackground, setPreviewBackground] = useState<LoungeRoomBackground | null>(null);
  const previewTheme = getLoungeTheme(params.get('theme') ?? loungeRoomSceneTheme({ id: 'preview', host_persona: host.id }));
  // One to one the preview has the chat's settings menu too (the record and the background; memories need an account).
  const [previewBackgroundOpen, setPreviewBackgroundOpen] = useState(false);
  const [previewMemoryOpen, setPreviewMemoryOpen] = useState(false);
  const previewInChat = capacity === 1 && !previewVoice;
  const previewPicker = capacity === 1 ? <LoungeBackgroundPicker current={previewBackground} ownTheme={previewTheme.id} {...(previewInChat ? { open: previewBackgroundOpen, onOpenChange: setPreviewBackgroundOpen } : {})}
    onPick={async choice => { if (choice && 'scene' in choice) throw new Error('함께 쓰는 장면은 실제 대화방에서 고를 수 있어요.'); setPreviewBackground(choice); }} onMake={async () => { throw new Error('배경 만들기는 실제 대화방에서 쓸 수 있어요.'); }} /> : undefined;
  const previewMemory = relationshipConfig && previewMemoryOpen ? <LoungeMemorySheet characterId={host.id} characterName={getLoungeCharacter(host.id)?.name ?? host.name} onClose={() => setPreviewMemoryOpen(false)} sample={loungePreviewMemoryBook(relationshipConfig.stages.filter(stage => stage.enabled !== false).map(stage => stage.id))} /> : null;
  return <>{previewMemory}<RoomView settingsItems={previewInChat ? [{ key: 'background', icon: <ImageIcon size={16} />, label: '배경', onSelect: () => setPreviewBackgroundOpen(true) },
    ...(relationshipConfig ? [{ key: 'memory', icon: <BookHeart size={16} />, label: '기억', hint: '기억·중요한 순간·관계의 흐름', onSelect: () => setPreviewMemoryOpen(true) }] : [])] : undefined} backgroundPicker={previewPicker} relationship={previewRelationship} relationshipChange={previewChange} chat={capacity === 1 && !previewVoice} onVoiceToggle={capacity === 1 ? () => setPreviewVoice(value => !value) : undefined} replySuggest={previewChat} chatModel={previewModel} onModelChange={capacity === 1 ? setPreviewModel : undefined} speechEngine={previewSpeech} speechUsage={previewSpeechUsage} session={session} onSessionAction={previewSessionAction} theme={previewBackground?.theme ?? previewTheme.id} hostId={host.id} topic={topic} capacity={capacity} messages={messages} members={demoMembers} speakers={demoPlaying && demoTurn > 0 && demoTurn <= demoMembers.length ? [demoMembers[demoTurn - 1].id] : []} aiSpeaking={demoPlaying && demoTurn === 0} pending={pending} status="active" remaining="60분 · 예시" preview micOn={false} connected={false} isHost error="" currentUserId="me" demoPlaying={demoPlaying} onDemoToggle={() => setDemoPlaying(value => !value)} onConnect={() => {}} onMic={() => {}} onAsk={() => reply(topic)} onStart={() => {}} onLeave={() => navigate('/')} /></>;
}

/** In a space the AI's role follows who is present: one person gets the one-to-one role, two or more the group role. */
const effectiveRoom = (room: LoungeRoom, members: LoungeMember[], now: number): LoungeRoom =>
  room.space_id ? { ...room, capacity: loungeIsSolo(room, members, now) ? 1 : room.capacity } : room;

function LoungeRoomPage({ roomId, incomingRing, callReceivedAt, user, onGuestRequest, onLoginRequest }: Props & { roomId: string; incomingRing?: string; callReceivedAt?: number }) {
  const navigate = useNavigate();
  const [room, setRoom] = useState<LoungeRoom | null>(null);
  const supportChat = room?.host_persona === loungeDogyeomId;
  const [answerAttempt] = useState(() => incomingRing ? crypto.randomUUID() : '');
  const [callReceived] = useState(() => callReceivedAt ?? Date.now());
  const [incomingAccepted, setIncomingAccepted] = useState(false);
  const [incomingFailure, setIncomingFailure] = useState('');
  const scheduledLesson = Boolean(incomingRing && loungeStartsScheduledLesson(room?.host_persona));
  const [greetingPending, setGreetingPending] = useState(Boolean(incomingRing));
  const [greetingSpeaking, setGreetingSpeaking] = useState(false);
  const incomingMessageStart = useRef(0);
  const callTicked = useRef(false);
  const endingIncoming = useRef(false);
  // The picked-up call's acceptance while it is on its way (connect_lounge_call), so hanging up can wait for it.
  const incomingAnswer = useRef<Promise<unknown> | null>(null);
  const leaveIncomingCall = () => {
    if (endingIncoming.current) return;
    endingIncoming.current = true;
    incomingCallEnded();
    audio.disconnect();
    const ticked = callTicked.current;
    callTicked.current = false;
    // The time is counted while the voice is still on, then the call is ended, and only then does the chat open: the chat
    // read the room with the voice still on and connected the call again. A slow network waits 4 seconds at most; the
    // page's cleanup ends the call after that.
    const end = (async () => {
      if (ticked) await tickLoungeCall(roomId).catch(() => {});
      if (incomingRing && incomingAnswer.current && await incomingAnswer.current.catch(() => null)) {
        await disconnectLoungeCall(incomingRing, roomId, answerAttempt).catch(() => {});
      }
    })();
    void Promise.race([end, new Promise(resolve => window.setTimeout(resolve, 4_000))])
      .finally(() => { if (mounted.current) navigate(`/lounge/${roomId}`, { replace: true }); });
  };
  // The background the member chose (rooms.background). The browser keeps a copy, so the choice holds on a database
  // that does not have the column yet.
  const backgroundKey = `lounge.background.${roomId}`;
  const [savedBackground, setSavedBackground] = useState<LoungeRoomBackground | null>(() => { try { return readLoungeRoomBackground(JSON.parse(localStorage.getItem(backgroundKey) ?? 'null')); } catch { return null; } });
  const background = readLoungeRoomBackground(room?.background) ?? savedBackground;
  const [backgroundUrl, setBackgroundUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!background?.image) { setBackgroundUrl(null); return; }
    let live = true;
    void signLoungeBackground(background.image).then(url => { if (live) setBackgroundUrl(url); });
    return () => { live = false; };
  }, [background?.image]);
  const keepBackground = (value: LoungeRoomBackground | null) => {
    setSavedBackground(value);
    try { if (value) localStorage.setItem(backgroundKey, JSON.stringify(value)); else localStorage.removeItem(backgroundKey); } catch { /* the room keeps it */ }
    setRoom(previous => previous ? { ...previous, background: value } : previous);
  };
  const [session, setSession] = useState<LoungeSession | null>(null);
  const [members, setMembers] = useState<LoungeMember[]>([]);
  const [messages, setMessages] = useState<LoungeMessage[]>([]);
  const [error, setError] = useState('');
  const [transcriptError, setTranscriptError] = useState('');
  const [pending, setPending] = useState(false);
  const [clock, setClock] = useState(() => Date.now());
  const [beta, setBeta] = useState<{ left: number; at: number; minutes: number; solo: boolean } | null>(null);
  const [retry, setRetry] = useState(0);
  const [micPrepared, setMicPrepared] = useState(false);
  const [starting, setStarting] = useState(false);
  // In a chat the reply shows as soon as it is written, before the room reloads with it saved.
  const [chatHostText, setChatHostText] = useState('');
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [photos, setPhotos] = useState<LoungePhotoView[]>([]);
  const [photoPending, setPhotoPending] = useState(false);
  const [photoPromptOpen, setPhotoPromptOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  // 예약 전화 (loungeScheduledCall.ts): offered when the database says this member may use it.
  const [callsAllowed, setCallsAllowed] = useState(false);
  const [callsOpen, setCallsOpen] = useState(false);
  const [photoUsage, setPhotoUsage] = useState<LoungePhotoUsage | null>(null);
  const photoBusy = useRef(false);
  const autoConnectAttempted = useRef(false);
  const autoMicAttempted = useRef(false);
  const autoStartAttempted = useRef(false);
  const busy = useRef(false);
  const mounted = useRef(true);
  const activeRoomId = useRef(roomId);
  const lastActivity = useRef(0);
  const lastAttempt = useRef(0);
  const lastHostEnded = useRef(0);
  const inputReadyAt = useRef(0);
  const hostBlocked = useRef(false);
  const nextHostAttempt = useRef(0);
  // The member's latest message when an AI turn last failed: a newer one asks again (see hostTurn).
  const failedAtMessage = useRef(0);
  // One-to-one failures in a row that passed without a notice (see hostTurn); each waits longer before the next try.
  const quietFailures = useRef(0);
  // A call the member just placed from the chat: the character picks up first, once, when the call is connected.
  const callPlaced = useRef(false);
  // A call just placed (its first tick starts the clock); a page opened onto a call in progress goes on from the last tick.
  const newCall = useRef(false);
  // The ringback heard while the call is put through, until the character picks up (see startCallRingback).
  const ringback = useRef<(() => void) | null>(null);
  // True from the call button until the character picks up: the call screen says it is calling and shows no mute state.
  const [ringing, setRinging] = useState(Boolean(incomingRing));
  const incomingFirstAudio = useCallback((prepared: boolean) => {
    setRinging(false);
    console.info(`[Lounge latency] ${JSON.stringify({ incomingCallFirstAudioMs: Date.now() - callReceived, prepared })}`);
  }, [callReceived]);
  const stopRingback = useCallback(() => { const stop = ringback.current; ringback.current = null; stop?.(); }, []);
  useEffect(() => stopRingback, [stopRingback]);
  // A story opens with its prologue full screen, and the character speaks only once the member starts it (LoungeStoryIntro).
  const [storyStarted, setStoryStarted] = useState(() => { try { return sessionStorage.getItem(`lounge.storyStarted.${roomId}`) === '1'; } catch { return false; } });
  const storyIntroOpen = useRef(false);
  const memberSpeaksFirst = useRef(false);
  const lastModeratorRequest = useRef<string | null>(null);
  const audioBlocked = useRef(false);
  const nextAudioAttempt = useRef(0);
  const transcribing = useRef(0);
  const roomNetworkError = useRef<string | null>(null);
  const clearRoomNetworkError = useCallback(() => {
    const message = roomNetworkError.current;
    if (!message) return;
    roomNetworkError.current = null;
    setError(previous => previous === message ? '' : previous);
  }, []);
  const [interactionError, setInteractionError] = useState('');
  const interactionBlockedRoom = useRef<string | null>(null);
  const reportInteractionError = useCallback((err: unknown) => {
    if (!mounted.current || activeRoomId.current !== roomId) return;
    if (err instanceof LoungeApiError && ['lounge_interaction_not_configured', 'lounge_session_expired'].includes(err.code ?? '') && !err.retryable) interactionBlockedRoom.current = roomId;
    setInteractionError(errorText(err));
  }, [roomId]);
  const hostRequest = useRef<AbortController | null>(null);
  const endingTurn = useRef<string | null>(null);
  const refreshAfterInput = useRef<() => Promise<void>>(async () => {});
  const answerNow = useRef<() => Promise<void>>(async () => {});
  // The reply a call's transcription request already started (see transcribeLoungeAudio), handed to the turn that plays it.
  const answerChained = useRef<(stream: ReadableStream<Uint8Array>) => Promise<void>>(async stream => { void stream.cancel().catch(() => {}); });
  const reviewAfterInput = useCallback(async () => {
    if (!mounted.current || activeRoomId.current !== roomId || interactionBlockedRoom.current === roomId) return;
    const refresh = refreshAfterInput.current;
    const started = performance.now();
    try {
      const checked = await reviewLoungeInteraction(roomId);
      if (!mounted.current || activeRoomId.current !== roomId || interactionBlockedRoom.current === roomId || checked.skipped) return;
      setInteractionError(checked.voiceSyncPending ? '음성 서버에 발언 제한을 적용 중이에요.' : '');
      await refresh();
    } catch (err) { reportInteractionError(err); }
    finally { console.info(`[Lounge latency] ${JSON.stringify({ interactionMs: Math.round(performance.now() - started) })}`); }
  }, [roomId, reportInteractionError]);
  // The browser that drives the AI: the owner of a created room, or in a space whoever holds the AI-voice lease.
  const [broadcaster, setBroadcaster] = useState<string | null>(null);
  const isHost = room?.space_id ? broadcaster === user?.id : room?.host_id === user?.id;
  const viewRoom = room ? effectiveRoom(room, members, clock) : null;
  // The member's personas (read for their own one-to-one chat, below). The narrative a persona carries with this character
  // takes the story card's place on screen, as it does for the model (2026-11-07), except in a consultation.
  const [personas, setPersonas] = useState<LoungeMemberPersonaRow[] | null>(null);
  const personasPending = Boolean(room && user && !user.isAnonymous && room.host_id === user.id && room.capacity === 1 && !room.space_id && personas === null);
  const personaStory = room && personas && !supportChat && !isLoungeConsultRoom(room.scenario?.id, room.host_persona) ? loungeRoomPersonaStory(room.member_persona, personas, room.host_persona) : undefined;
  const roomScenario = personaStory && room && personas ? loungePersonaStoryScenario(personaStory, loungeRoomPersonaRow(room.member_persona, personas)) : room?.scenario ?? null;
  // Only a story that has not begun: once the character has spoken, the prologue stays as the box at the top of the chat.
  const storyIntro = Boolean(!incomingRing && room && roomScenario && !personasPending && isHost && room.capacity === 1 && !storyStarted && !messages.some(message => message.kind === 'host' || message.kind === 'human'));
  // A story in episodes: once an episode is done the next one opens full screen, and its first scene is told when the member starts it.
  const storyEpisodes = loungeStoryEpisodesOn ? roomScenario?.episodes ?? [] : [];
  const storyState = storyEpisodes.length ? normalizeLoungeStoryState(room?.story_state, storyEpisodes) : null;
  const [episodeShown, setEpisodeShown] = useState(() => { try { return Number(sessionStorage.getItem(`lounge.episodeShown.${roomId}`)) || 0; } catch { return 0; } });
  const episodeIntro = Boolean(!incomingRing && storyState && isHost && room?.capacity === 1 && storyState.episode > 0 && !storyState.opened && episodeShown < storyState.episode);
  storyIntroOpen.current = storyIntro || episodeIntro;
  // A story card's prologue ends on the character's own line, so the member starts the conversation. The member's own narrative
  // (a persona story) and a consultation have no such line: the character still opens those.
  memberSpeaksFirst.current = Boolean(incomingRing || (room && room.scenario && !personaStory && !isLoungeConsultRoom(room.scenario.id, room.host_persona)));
  // A story's background follows its episode (2026-10-30): when the background was not chosen for this episode (none
  // yet, one chosen in an earlier episode, or a new episode whose first scene is not told yet), the server picks a place
  // or a shared scene that fits, or makes one and shares it. Until it answers the room shows what it had. Once a room and
  // episode, so a failure is not asked again and again.
  const sceneEpisode = storyState ? storyState.episode + 1 : 0;
  const sceneWanted = Boolean(storyState && room && user && !user.isAnonymous && room.capacity === 1 && !room.space_id && room.host_id === user.id
    && (!background || (background.episode !== undefined ? background.episode !== sceneEpisode : !storyState.opened)));
  const sceneAsked = useRef(new Set<string>());
  useEffect(() => {
    if (!sceneWanted || sceneAsked.current.has(`${roomId}:${sceneEpisode}`)) return;
    sceneAsked.current.add(`${roomId}:${sceneEpisode}`);
    void matchLoungeSceneBackground(roomId).then(result => { const picked = readLoungeRoomBackground(result.background); if (picked) keepBackground(picked); })
      .catch(err => console.warn('[Lounge scene] not matched', err instanceof Error ? err.message.slice(0, 80) : 'error'));
  // keepBackground only writes state; the room and episode decide when to ask.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneWanted, sceneEpisode, roomId]);
  // The background follows the place (2026-11-07), on the v4 engine's scene since 2026-11-09: the server is asked when the
  // room is opened and again after each reply, and it decides (loungeSceneFollow.ts): at the start the stated place, at once on
  // an explicit move, otherwise only when the scene has settled somewhere else for a while. It only reuses a background that
  // exists and leaves one the member chose, so most asks change nothing. The reply's scene is saved a moment after the reply
  // itself, so each reply is asked about twice, a few seconds apart.
  const latestHostId = messages.filter(message => message.kind === 'host').at(-1)?.id;
  const placeFollowed = useRef<{ room: string; at: number } | null>(null);
  const followsPlace = Boolean(room && user && !user.isAnonymous && room.capacity === 1 && !room.space_id && room.host_id === user.id && !storyState && loungeSceneAutoOn(room.background));
  // An answer that comes after the member picked a background by hand (the follow turns itself off then) is not shown.
  const followingPlace = useRef(followsPlace);
  useEffect(() => { followingPlace.current = followsPlace; }, [followsPlace]);
  useEffect(() => {
    if (!followsPlace) return;
    const ask = () => {
      if (!mounted.current || document.visibilityState === 'hidden') return;
      const last = placeFollowed.current;
      if (last && last.room === roomId && Date.now() - last.at < 2000) return;
      placeFollowed.current = { room: roomId, at: Date.now() };
      void matchLoungeSceneBackground(roomId, true).then(result => { const picked = readLoungeRoomBackground(result.background); if (picked && mounted.current && followingPlace.current) keepBackground(picked); })
        .catch(err => console.warn('[Lounge scene] not followed', err instanceof Error ? err.message.slice(0, 80) : 'error'));
    };
    const timers = [window.setTimeout(ask, 2500), window.setTimeout(ask, 9000)];
    return () => timers.forEach(window.clearTimeout);
  // keepBackground only writes state; the room and its latest reply decide when to ask.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [followsPlace, latestHostId, roomId]);
  const chat = isLoungeChatRoom(room);
  // Characters and English tutors can call; training, classes, travel and members' own characters cannot yet.
  const callCharacter = room && room.capacity === 1 && !room.space_id && room.host_id === user?.id && !user.isAnonymous
    && !isLoungeCustomCharacterId(room.host_persona) && !loungeTrainingKindOf(room.host_persona) && !loungeClassKindOf(room.host_persona) && !isLoungeTravelCompanion(room.host_persona) ? room.host_persona : '';
  useEffect(() => {
    setCallsAllowed(false);
    if (!callCharacter) return;
    let cancelled = false;
    // Before the migration there is no such function: the item is not shown.
    void getLoungeCalls(callCharacter).then(result => { if (!cancelled) setCallsAllowed(result.allowed); }).catch(() => {});
    return () => { cancelled = true; };
  }, [callCharacter]);
  // A member's character is read and registered before the room is drawn with it.
  const customCharacter = useLoungeCustomCharacter(room?.host_persona);
  // Photos are kept per member, so they come in the member's own chat and not for a guest.
  // A member's character sends photos only from a portrait the AI made.
  const photoRoom = Boolean(chat && user && !user.isAnonymous && room?.host_id === user.id && (!customCharacter.row || customCharacter.row.portrait_source === 'ai'));
  useEffect(() => {
    if (!photoRoom) return;
    let cancelled = false;
    void loadLoungeRoomPhotos(roomId).then(list => { if (!cancelled) setPhotos(list); }).catch(() => { /* The conversation works without its photos. */ });
    void getMyLoungePhotoUsage().then(usage => { if (!cancelled) setPhotoUsage(usage); }).catch(() => { /* No count shown. */ });
    return () => { cancelled = true; };
  }, [photoRoom, roomId]);
  // `request` when the member asked (an error is shown), `character` when the character sends one unasked (quietly skipped).
  const requestPhoto = useCallback(async (source: 'request' | 'character', scene?: string) => {
    if (photoBusy.current) return;
    photoBusy.current = true; setPhotoPending(true);
    try {
      const result = await requestLoungePhoto(roomId, source, scene);
      const [view] = result.post ? await withPhotoUrls([result.post]) : [];
      if (!mounted.current) return;
      if (view) setPhotos(list => [...list, view]);
      if (typeof result.left === 'number') setPhotoUsage(usage => usage ? { ...usage, used: usage.daily - result.left! } : usage);
    } catch (err) {
      console.warn('[Lounge photo] not sent', { source, code: err instanceof LoungeApiError ? err.code : undefined });
      if (mounted.current && source === 'request') setError(errorText(err));
    } finally { photoBusy.current = false; if (mounted.current) setPhotoPending(false); }
  }, [roomId]);
  const photoRequest = useRef(requestPhoto);
  useEffect(() => { photoRequest.current = photoRoom ? requestPhoto : async () => {}; }, [photoRoom, requestPhoto]);
  const relationshipHost = Boolean(viewRoom && (viewRoom.capacity === 1 || viewRoom.space_id) && isLoungeRelationshipHost(viewRoom.host_persona));
  const [relationship, setRelationship] = useState<RelationshipView | null>(null);
  // What the last message changed, shown on the status card for a moment; `id` tells one change from the next.
  const [relationshipChange, setRelationshipChange] = useState<LoungeRelationshipChange | null>(null);
  const transcript = useCallback(async (blob: Blob, turnId?: string) => {
    if (!mounted.current || audioBlocked.current) return;
    transcribing.current += 1;
    const started = performance.now();
    try {
      const delay = Math.max(0, nextAudioAttempt.current - Date.now());
      if (delay) await new Promise(resolve => setTimeout(resolve, delay));
      if (!mounted.current || audioBlocked.current) return;
      // A call that is ready to be answered asks for the reply in the same request, so the character answers as soon as
      // what was said is written down. Anything else (a turn of a table, a character still speaking, a failed earlier
      // reply) is answered the usual way afterwards.
      const chain = () => {
        const latest = current.current, room = latest.room;
        return loungeCallChain && !turnId && Boolean(room && room.capacity === 1 && !room.space_id && !isLoungeChatRoom(room) && room.status === 'active' && latest.isHost
          && !room.guided_session && !(room.study_required && !room.topic_study) && latest.audio.connected && latest.audio.audioReady && !latest.audio.aiSpeaking
          && !latest.audio.speakers.length && !latest.audio.getSpeechActivity().recording && !latest.restrictedIds.includes(room.host_id) && !busy.current
          && !hostBlocked.current && Date.now() >= nextHostAttempt.current && Date.now() - lastAttempt.current >= loungeHostCooldownMs(room.capacity, false));
      };
      let result;
      try { result = await transcribeLoungeAudio(roomId, blob, undefined, turnId, chain(), isLoungeTutor(current.current.room?.host_persona)); }
      catch (err) {
        if (!(err instanceof LoungeApiError) || err.code !== 'lounge_audio_cooldown') throw err;
        await new Promise(resolve => setTimeout(resolve, err.retryAfterSeconds * 1000));
        if (!mounted.current || audioBlocked.current) return;
        result = await transcribeLoungeAudio(roomId, blob, undefined, turnId, chain(), isLoungeTutor(current.current.room?.host_persona));
      }
      if (!mounted.current || activeRoomId.current !== roomId) { void result.stream?.cancel().catch(() => {}); return; }
      setTranscriptError('');
      if (result.posted) {
        if (user) trackMetaOnce('FirstConversation', user.id);
        // Display committed speech immediately. Neither the display refresh nor
        // protection inference holds the ordered audio queue or the ending button.
        inputReadyAt.current = Date.now();
        // The refresh reports its own errors; do not repeat a passing failure as a transcription notice.
        void refreshAfterInput.current().catch(() => {});
        void reviewAfterInput();
        // The reply began in the same request: it plays now, without the settle wait and a second request.
        if (result.stream) void answerChained.current(result.stream);
      }
      console.info(`[Lounge latency] ${JSON.stringify({ transcriptionMs: Math.round(performance.now() - started), chained: Boolean(result.stream) })}`);
    }
    catch (err) {
      if (err instanceof LoungeApiError) {
        audioBlocked.current = !err.retryable;
        nextAudioAttempt.current = Date.now() + err.retryAfterSeconds * 1000;
        if (!err.retryable && err.code?.startsWith('openai_')) hostBlocked.current = true;
      }
      // One to one, a transcription that failed for a passing reason is not announced (see hostTurn).
      const solo = current.current.room?.capacity === 1 && !current.current.room.space_id;
      if (mounted.current && !(solo && (!(err instanceof LoungeApiError) || err.retryable))) setTranscriptError(errorText(err));
    }
    finally {
      transcribing.current -= 1;
      // One to one, the character answers as soon as what was said is written down, instead of at the next check of the
      // room; a turn that cannot start yet (still speaking, another clip) is picked up there as before.
      const room = current.current.room;
      if (!transcribing.current && room?.capacity === 1 && !isLoungeChatRoom(room) && inputReadyAt.current >= Date.now() - 1000)
        setTimeout(() => { if (mounted.current) void answerNow.current(); }, loungeSoloTiming.settleAfterTranscriptMs);
    }
  }, [roomId, reviewAfterInput, user]);
  // "Suggest my reply": picking one posts it like a spoken turn, so the character answers it the same way.
  const replySuggest = useMemo(() => ({
    suggest: async () => {
      const result = await suggestLoungeReplies(roomId);
      if (!result.replies?.length) throw new Error('답변 추천을 받지 못했어요. 잠시 뒤 다시 눌러 주세요.');
      return result.replies;
    },
    send: async (text: string) => {
      await postLoungeText(roomId, text);
      if (user) trackMetaOnce('FirstConversation', user.id);
      if (!mounted.current || activeRoomId.current !== roomId) return;
      inputReadyAt.current = Date.now();
      // A chat answers the message at once instead of after the room has been reloaded; a turn already under way picks
      // it up when it ends, as before.
      if (isLoungeChatRoom(current.current.room)) void answerNow.current();
      void refreshAfterInput.current().catch(err => { if (mounted.current && activeRoomId.current === roomId) setTranscriptError(errorText(err)); });
      void reviewAfterInput();
    },
  }), [roomId, reviewAfterInput, user]);
  const restrictedIds = restrictedLoungeMembers(members, clock);
  // The voice engine the member chose, kept for every room on this device.
  const [speechUsage, setSpeechUsage] = useState<LoungeSpeechUsage | undefined>();
  // The month's minutes in calls, as the server counted them, and what the plan allows.
  // `at` is when it was read: between the server's counts the call screen adds the seconds since.
  const [callUsage, setCallUsage] = useState<(LoungeCallUsage & { at: number }) | null>(null);
  // The engine that speaks, for the host's playback gain: a premium one only while it is open to this member.
  // Every character speaks with ElevenLabs (2026-10-26); there is no voice to choose.
  const spokenEngine = loungeDefaultSpeechEngine(room?.host_persona ?? '');
  const audio = useLoungeAudio(roomId, (room?.space_id ? broadcaster : room?.host_id) ?? '', transcript, viewRoom?.capacity, room?.guided_session && !isLoungeFreeStage(session) ? { allowed: session?.speaker_id === user?.id && session?.state === 'speaking', speakerId: session?.state === 'speaking' ? session.speaker_id : null, turnId: session?.turn_id } : undefined, restrictedIds, getLoungeHostLoudness(room?.host_persona, spokenEngine));
  const voiceProfiles = useRef(new Map<string, (typeof audio.participants)[number]>());
  useEffect(() => { for (const participant of audio.participants) voiceProfiles.current.set(participant.id, participant); }, [audio.participants]);
  const current = useRef({ room: viewRoom, session, messages, audio, isHost, restrictedIds });
  useEffect(() => { current.current = { room: viewRoom, session, messages, audio, isHost, restrictedIds }; }, [viewRoom, session, messages, audio, isHost, restrictedIds]);
  const applySession = useCallback((incoming: LoungeSession | null) => {
    const value = newerLoungeSession(current.current.session, incoming);
    current.current = { ...current.current, session: value }; setSession(value);
  }, []);
  const disconnectUnavailableRoom = audio.disconnect;
  const reportRoomError = useCallback((err: unknown) => {
    if (!mounted.current || activeRoomId.current !== roomId) return;
    // Keep an open one-to-one conversation while polling retries; a passing refresh failure is not a notice.
    const solo = current.current.room?.capacity === 1 && !current.current.room.space_id;
    if (solo && (!(err instanceof LoungeApiError) || err.retryable)) {
      console.warn('[Lounge room] refresh failed', { code: err instanceof LoungeApiError ? err.code : undefined, message: errorText(err).slice(0, 120) });
      return;
    }
    setError(errorText(err));
    if (err instanceof LoungeApiError && err.code === 'lounge_network_error') roomNetworkError.current = err.message;
    if (err instanceof LoungeApiError && err.code === 'lounge_access_denied') {
      current.current = { ...current.current, room: null, session: null };
      setRoom(null); setSession(null);
      hostRequest.current?.abort(); disconnectUnavailableRoom();
    }
  }, [roomId, disconnectUnavailableRoom]);
  const refreshAfterMessage = useCallback(async () => {
    let state;
    try { state = await loadLounge(roomId); }
    catch (err) { reportRoomError(err); throw err; }
    if (!mounted.current || activeRoomId.current !== roomId) return;
    clearRoomNetworkError();
    setRoom(state.room); applySession(state.session ?? null); setMembers(state.members); setMessages(state.messages);
    current.current = { ...current.current, room: effectiveRoom(state.room, state.members, Date.now()), messages: state.messages };
  }, [roomId, applySession, reportRoomError, clearRoomNetworkError]);
  useEffect(() => { refreshAfterInput.current = refreshAfterMessage; }, [refreshAfterMessage]);
  const studyRoomEnded = room?.status === 'ended';
  useEffect(() => {
    if (!isHost || !room?.study_required || room.topic_study || studyRoomEnded) return;
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout>;
    const prepare = async () => {
      try {
        const result = await prepareLoungeTopic(roomId);
        if (cancelled || !mounted.current || activeRoomId.current !== roomId) return;
        if (result.study) await refreshAfterMessage();
        else retryTimer = setTimeout(() => void prepare(), 10_000);
      } catch (err) {
        if (cancelled || !mounted.current) return;
        setError(errorText(err));
        if (err instanceof LoungeApiError && !err.retryable) { hostBlocked.current = true; return; }
        retryTimer = setTimeout(() => void prepare(), err instanceof LoungeApiError ? err.retryAfterSeconds * 1000 : 60_000);
      }
    };
    void prepare();
    return () => { cancelled = true; clearTimeout(retryTimer); };
  }, [roomId, isHost, room?.study_required, room?.topic_study, studyRoomEnded, refreshAfterMessage]);
  useEffect(() => { if (audio.speakers.length && !audio.aiSpeaking) lastActivity.current = Date.now(); }, [audio.speakers, audio.aiSpeaking]);
  const ownRestricted = restrictedIds.includes(user?.id ?? '');
  const stopSafetyMicrophone = audio.stopMicrophone;
  const stopSafetyHost = audio.stopHost;
  useEffect(() => {
    if (!ownRestricted) return;
    stopSafetyMicrophone();
    if (isHost) { hostRequest.current?.abort(); stopSafetyHost(); }
  }, [ownRestricted, isHost, stopSafetyMicrophone, stopSafetyHost]);
  useEffect(() => {
    if (!isHost || room?.status !== 'active') return;
    let cancelled = false, running = false;
    // A one-to-one room has nobody else to protect in its voice room: it asks the server only to review a new message,
    // and to apply a restriction to the call while one is still waiting (a group room checks every time).
    let syncPending = false;
    const check = async () => {
      if (running || cancelled || interactionBlockedRoom.current === roomId) return;
      const latest = current.current.room, oneToOne = Boolean(latest && latest.capacity === 1 && !latest.space_id);
      const message = current.current.messages.find(item => item.kind === 'human' && item.reviewed_at === null
        && (item.review_attempts ?? 0) < 3 && Date.parse(item.created_at) > Date.now() - 120_000);
      if (oneToOne && !message && !syncPending) return;
      running = true;
      let safetyError = '';
      try {
        if (!oneToOne || syncPending) try { await syncLoungeSafety(roomId); syncPending = false; }
        catch (err) {
          safetyError = errorText(err);
          if (!cancelled) reportInteractionError(err);
        }
        if (cancelled || interactionBlockedRoom.current === roomId) return;
        if (message) {
          const result = await reviewLoungeInteraction(roomId, message.id);
          if (result.voiceSyncPending) { safetyError = '발언 제한의 음성 연결 반영을 다시 시도하고 있어요.'; syncPending = true; }
        }
        if (!cancelled && interactionBlockedRoom.current !== roomId) { setInteractionError(safetyError); await refreshAfterMessage(); }
      } catch (err) { if (!cancelled) reportInteractionError(err); }
      finally { running = false; }
    };
    const kickoff = setTimeout(() => void check(), 1000);
    const interval = setInterval(() => void check(), 5000);
    return () => { cancelled = true; clearTimeout(kickoff); clearInterval(interval); };
  }, [isHost, room?.status, roomId, refreshAfterMessage, reportInteractionError]);

  useEffect(() => {
    activeRoomId.current = roomId;
    mounted.current = true;
    return () => { mounted.current = false; hostRequest.current?.abort(); };
  }, [roomId]);
  const userId = user?.id, userNickname = user?.nickname;
  useEffect(() => {
    if (!userId || !userNickname) return;
    let cancelled = false, refreshing = false, joined = false, lastMessageId = 0, ticks = 0;
    let answering: ReturnType<typeof answerLoungeCall> | undefined;
    const refresh = async () => {
      if (refreshing) return; refreshing = true;
      try {
        const state = await loadLounge(roomId);
        if (!cancelled) { clearRoomNetworkError(); setRoom(state.room); applySession(state.session ?? null); setMembers(state.members); setMessages(state.messages); lastMessageId = Math.max(0, ...state.messages.map(message => message.id)); }
      }
      catch (err) {
        if (!cancelled) {
          if (err instanceof LoungeApiError && err.code === 'lounge_access_denied') joined = false;
          reportRoomError(err);
        }
      }
      finally { refreshing = false; }
    };
    const accept = () => {
      if (!incomingRing) return;
      const answer = () => answerLoungeCall(incomingRing, roomId, answerAttempt, userNickname);
      answering = answer().catch(err => {
        if (!cancelled && err instanceof LoungeApiError && err.code === 'lounge_network_error') return answer();
        throw err;
      });
      incomingAnswer.current = answering;
      void answering.then(result => {
        if (cancelled || endingIncoming.current) return;
        if (!result) throw new Error('이미 받았거나 종료된 전화예요.');
        joined = true;
        incomingMessageStart.current = result.latestMessage;
        newCall.current = !result.greeted;
        setRoom(result.room);
        setIncomingAccepted(true);
        if (result.greeted) { setRinging(false); setGreetingPending(false); }
        // Tutor lessons keep voice_on (LiveKit) but RoomView shows chat+lesson cards instead of LoungeCall.
        // The lock-screen call display stays until that lesson call ends.
        // The accepted room is ready to connect. Members and chat history load alongside the call.
        void refresh();
      }).catch(err => { if (!cancelled) { setIncomingFailure(errorText(err)); incomingCallEnded(); } });
    };
    // The first StrictMode effect exits before it can accept a call.
    const acceptTimer = incomingRing ? window.setTimeout(accept, 0) : undefined;
    if (!incomingRing) void resumeLoungeChat(roomId).catch(() => roomId).then(opened => {
      if (cancelled) return;
      if (opened && opened !== roomId) { navigate(`/lounge/${opened}`, { replace: true }); return; }
      return joinLounge(roomId, userNickname).then(() => { if (!cancelled) { joined = true; void refresh(); } });
    }).catch(err => { if (!cancelled) setError(errorText(err)); });
    // A group room changes every second (people, turns); a one-to-one room changes when a message arrives. There the
    // page reads the whole room every ten seconds and in between only asks for a newer message id, reading the room
    // again at once when there is one: about one small request a second instead of three large ones.
    const poll = async () => {
      if (!joined || refreshing) return;
      const latest = current.current.room;
      if (!(latest && latest.capacity === 1 && !latest.space_id && lastMessageId) || ++ticks % 10 === 0) { await refresh(); return; }
      try { if (await hasNewLoungeMessage(roomId, lastMessageId) && !cancelled) await refresh(); }
      catch (err) { if (!cancelled) reportRoomError(err); }
    };
    const interval = setInterval(() => void poll(), 1000);
    return () => {
      cancelled = true;
      window.clearTimeout(acceptTimer);
      clearInterval(interval);
      if (incomingRing && answering) void answering.catch(() => null).then(async () => {
        if (callTicked.current) await tickLoungeCall(roomId).catch(() => {});
        await disconnectLoungeCall(incomingRing, roomId, answerAttempt);
      }).catch(() => {});
    };
  }, [roomId, userId, userNickname, retry, applySession, reportRoomError, clearRoomNetworkError, navigate, incomingRing, answerAttempt]);

  const greetingHost = room?.voice_on ? room.host_persona : undefined;
  useEffect(() => {
    if (!incomingRing || !incomingAccepted || !greetingPending || !greetingHost || incomingFailure) return;
    const liveOpening = () => { callPlaced.current = true; setGreetingPending(false); };
    if (!Object.hasOwn(loungeCallGreetings, greetingHost)) { liveOpening(); return; }

    const controller = new AbortController();
    const { signal } = controller;
    // Both openings load while the server decides whether this member hears the character's 반말 one.
    const clip = (casual: boolean) => {
      const audio = new Audio(loungeCallGreetingUrl(greetingHost, casual));
      audio.preload = 'auto';
      audio.volume = Math.min(1, getLoungeHostLoudness(greetingHost, 'eleven-v4-turbo'));
      return audio;
    };
    const clips = { polite: clip(false), casual: Object.hasOwn(loungeCallCasualGreetings, greetingHost) ? clip(true) : undefined };
    const finish = () => { setGreetingSpeaking(false); setGreetingPending(false); };
    for (const audio of [clips.polite, clips.casual]) if (audio) audio.onended = finish;
    const requestGreeting = () => requestLoungeCallGreeting(incomingRing, roomId, answerAttempt, greetingHost, signal);
    void (async () => {
      let ready = false;
      try {
        const result = await requestGreeting().catch(err => {
          if (!signal.aborted && err instanceof LoungeApiError && err.code === 'lounge_network_error') return requestGreeting();
          throw err;
        });
        if (signal.aborted || endingIncoming.current) return;
        ready = result.ready;
        if (!ready) { liveOpening(); return; }
        await (result.casual && clips.casual ? clips.casual : clips.polite).play();
        if (!signal.aborted && !endingIncoming.current) { setGreetingSpeaking(true); incomingFirstAudio(true); }
      } catch (err) {
        if (signal.aborted || endingIncoming.current) return;
        if (err instanceof LoungeApiError && err.code === 'lounge_speech_allowance') {
          setIncomingFailure(errorText(err));
          void disconnectLoungeCall(incomingRing, roomId, answerAttempt).catch(() => {});
          return;
        }
        if (!ready && err instanceof LoungeApiError && ['lounge_schema_not_ready', 'lounge_http_404', 'lounge_http_400'].includes(err.code ?? '')) {
          liveOpening(); return;
        }
        console.warn('[Lounge call] greeting failed', { prepared: ready, code: err instanceof LoungeApiError ? err.code : undefined });
        setRinging(false);
        finish();
      }
    })();
    return () => {
      controller.abort();
      for (const audio of [clips.polite, clips.casual]) if (audio) { audio.onended = null; audio.pause(); audio.removeAttribute('src'); audio.load(); }
    };
  }, [answerAttempt, greetingHost, greetingPending, incomingAccepted, incomingFailure, incomingFirstAudio, incomingRing, roomId]);
  useEffect(() => {
    if (!room?.status || room.status === 'ended' || !userId) return;
    let cancelled = false, running = false;
    const heartbeat = async () => {
      if (running || cancelled) return;
      running = true;
      try { await controlLounge(roomId, 'heartbeat'); }
      catch (err) { if (!cancelled) reportRoomError(err); }
      finally { running = false; }
      // The beta allowance is read after each heartbeat (which is what the server counts). If it cannot be read,
      // for example before the limits are installed, the room simply runs without a countdown.
      try {
        const usage = await getMyLoungeBetaUsage();
        const solo = current.current.room?.capacity === 1;
        const left = solo ? usage.soloLeft : usage.groupLeft;
        if (!cancelled) setBeta(usage.limited && left !== null ? { left, at: Date.now(), minutes: Math.round((solo ? usage.soloLimit : usage.groupLimit) / 60), solo } : null);
      } catch { /* no countdown */ }
    };
    const resume = async () => {
      if (document.visibilityState === 'hidden' || cancelled) return;
      await heartbeat();
      if (cancelled) return;
      try { await refreshAfterMessage(); }
      catch { return; }
      const latest = current.current;
      if (isLoungeChatRoom(latest.room)) return;
      if (!cancelled && latest.room?.status !== 'ended' && !latest.audio.connected && !latest.audio.connecting && !latest.audio.duplicateKicked) await latest.audio.connect();
      else if (!cancelled && latest.audio.connected) latest.audio.enableAudio();
    };
    const onResume = () => { void resume(); };
    void heartbeat();
    const interval = setInterval(() => { void heartbeat(); }, 15_000);
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('pageshow', onResume);
    window.addEventListener('online', onResume);
    return () => { cancelled = true; clearInterval(interval); document.removeEventListener('visibilitychange', onResume); window.removeEventListener('pageshow', onResume); window.removeEventListener('online', onResume); };
  }, [roomId, room?.status, userId, reportRoomError, refreshAfterMessage]);
  useEffect(() => { const interval = setInterval(() => setClock(Date.now()), 1000); return () => clearInterval(interval); }, []);
  const spaceTable = Boolean(room?.space_id) && room?.status === 'active';

  useEffect(() => {
    if (!spaceTable || !userId) return;
    let cancelled = false, running = false;
    const claim = async () => {
      if (running || cancelled) return;
      running = true;
      try { const holder = await claimLoungeBroadcaster(roomId); if (!cancelled) setBroadcaster(holder); }
      catch { /* The next call retries; the room keeps working without AI voice meanwhile. */ }
      finally { running = false; }
    };
    const kickoff = setTimeout(() => void claim(), 0);
    const interval = setInterval(() => void claim(), 4000);
    return () => { cancelled = true; clearTimeout(kickoff); clearInterval(interval); };
  }, [spaceTable, userId, roomId]);
  const betaSeconds = beta ? Math.max(0, Math.ceil(beta.left - (clock - beta.at) / 1000)) : null;
  // A 1:1 allowance is voice time only: a chat does not use it, and running out turns the voice off (the server
  // does that on the next heartbeat) instead of ending the conversation.
  const betaCounting = Boolean(beta && !(beta.solo && chat));
  const betaOut = betaSeconds === 0 && !beta?.solo;
  const soloVoiceOut = Boolean(beta?.solo && betaSeconds === 0);
  const betaNotice = !beta ? '' : soloVoiceOut
    ? `베타 기간에는 캐릭터와의 음성 대화를 하루 ${beta.minutes}분까지 할 수 있어요. 오늘 음성 시간을 다 썼어요. 채팅으로는 계속 이야기할 수 있어요.`
    : betaOut
      ? `베타 기간에는 함께하는 대화방을 하루 ${beta.minutes}분까지 이용할 수 있어요. 오늘 시간을 다 썼어요. 내일 다시 만나요.`
      : betaCounting && betaSeconds !== null && betaSeconds <= 60 ? `오늘 ${beta.solo ? '음성 대화' : '베타 이용'} 시간이 1분 남았어요.` : '';
  const ended = room?.status === 'ended' || betaOut || Boolean(room?.expires_at && Date.parse(room.expires_at) <= clock);
  // One to one (a chat or a call) only what the member must act on is said: another window took the voice, the
  // microphone, turning the sound on. Passing failures (a slow transcription, a voice that did not play, the safety
  // review) are not; the page tries again by itself. A group room says everything as before.
  const soloRoom = Boolean(room && room.capacity === 1 && !room.space_id);
  // The chat's settings menu (2026-10-29): the memories, the background sheet and the persona of one's own chat.
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [backgroundOpen, setBackgroundOpen] = useState(false);
  // Declared with the other state, above the early returns: a hook after them changes the hook count when the room loads (React error 310).
  const [sceneAutoBusy, setSceneAutoBusy] = useState(false);
  const personaPreferenceTaken = useRef(false);
  const [innerVoice, setInnerVoice] = useState(loadLoungeInnerVoice);
  const ownMemberChat = Boolean(soloRoom && room && user && !user.isAnonymous && room.host_id === user.id);
  useEffect(() => { if (ownMemberChat) void listMyLoungePersonas().then(setPersonas, () => setPersonas([])); }, [ownMemberChat]);
  // The persona picked on the character's page is taken once by a conversation that has none chosen yet (2026-11-18), and only before it starts:
  // a conversation keeps the persona it began with (2026-12-02, by the owner).
  useEffect(() => {
    if (!ownMemberChat || !room || !personas || personaPreferenceTaken.current || room.member_persona) return;
    personaPreferenceTaken.current = true;
    if (messages.some(message => message.kind === 'human' || message.kind === 'host')) return;
    const wanted = loungePersonaToApply(loadLoungePersonaPreference(room.host_persona), personas.map(persona => persona.id));
    if (!wanted) return;
    void setLoungeRoomPersona(roomId, 'id' in wanted ? wanted.id : null, 'none' in wanted).then(chosen => setRoom(previous => previous ? { ...previous, member_persona: chosen } as typeof previous : previous), () => { /* The default persona stays. */ });
  }, [ownMemberChat, room, personas, roomId, messages]);
  const roomNotice = !soloRoom ? error || transcriptError || interactionError || audio.error
    : error || transcriptError || (/다른 창이나 기기|마이크|소리 켜기/.test(audio.error) ? audio.error : '');
  const disconnectAudio = audio.disconnect;
  useEffect(() => { if (ended || chat || incomingFailure) disconnectAudio(); }, [ended, chat, disconnectAudio, incomingFailure]);
  useEffect(() => { if (ended || (!chat && !audio.connected)) hostRequest.current?.abort(); }, [ended, chat, audio.connected]);
  const [modelBusy, setModelBusy] = useState(false);
  const changeModel = async (model: string) => {
    setModelBusy(true); setError('');
    try { await setLoungeModel(roomId, model); await refreshAfterMessage(); }
    catch (err) { if (mounted.current) setError(errorText(err)); }
    finally { if (mounted.current) setModelBusy(false); }
  };
  const toggleVoice = async () => {
    if (!room || voiceBusy) return;
    const on = isLoungeChatRoom(room);
    setVoiceBusy(true); setError('');
    try {
      // The ringback starts here, in the tap itself, before any network call: a page may make sound inside a tap, and the
      // tone was starting only after the server had answered.
      stopRingback();
      if (on) { setRinging(true); ringback.current = startCallRingback(() => setRinging(false)); }
      // Ending a call: the time since the last tick is counted before the voice is turned off (after it, the server no longer counts).
      if (!on) await tickLoungeCall(roomId).catch(() => {});
      // A call of the member's own, or the end of one (after its time is counted): the character no longer counts as the one who called.
      await endLoungeCall(roomId).catch(() => {});
      await setLoungeVoice(roomId, on);
      callPlaced.current = on; newCall.current = on;
      // Turning the voice on connects and prepares the microphone again, as on entering a voice room.
      if (on) { autoConnectAttempted.current = false; autoMicAttempted.current = false; }
      setMicPrepared(false);
      await refreshAfterMessage();
    } catch (err) { stopRingback(); if (mounted.current) setError(errorText(err)); }
    finally { if (mounted.current) setVoiceBusy(false); }
  };
  // A conversation that lasts: five minutes connected to an active room, reported once per member.
  const meId = user?.id;
  useEffect(() => {
    if (!meId || !(audio.connected || chat) || room?.status !== 'active') return;
    const timer = setTimeout(() => void trackMetaOnce('ConversationEngaged', meId), 5 * 60_000);
    return () => clearTimeout(timer);
  }, [meId, audio.connected, chat, room?.status]);
  const connectAudio = audio.connect;
  const prepareMicrophone = audio.startMicrophone;
  const readSpeechActivity = audio.getSpeechActivity;
  const sessionAction = useCallback(async (kind: LoungeSessionAction) => {
    const state = current.current;
    const finishing = kind === 'done' || kind === 'pass';
    const turn = state.session?.turn_id;
    if (finishing && endingTurn.current === turn) return;
    if (finishing) endingTurn.current = turn ?? null;
    try {
      if (finishing) {
        await state.audio.flushUtterance();
        if (current.current.session?.turn_id !== turn) return;
      }
      const value = await controlLoungeSession(roomId, kind, turn);
      if (!mounted.current || activeRoomId.current !== roomId) return;
      applySession(value);
      await refreshAfterMessage();
    } finally { if (finishing && endingTurn.current === turn) endingTurn.current = null; }
  }, [roomId, refreshAfterMessage, applySession]);
  useEffect(() => {
    if (ended || session?.state !== 'speaking' || session.speaker_id !== user?.id) return;
    const turn = session.turn_id;
    const voicedAtStart = readSpeechActivity().voicedMs ?? 0;
    let running = false;
    const interval = setInterval(() => {
      const state = current.current;
      if (running || state.session?.turn_id !== turn || state.room?.status !== 'active' || state.audio.aiSpeaking) return;
      if (!shouldAutoFinishLoungeTurn(state.session, state.audio.getSpeechActivity(), voicedAtStart)) return;
      running = true;
      void sessionAction('done').catch(reportRoomError).finally(() => { running = false; });
    }, 1000);
    return () => clearInterval(interval);
  }, [ended, session?.turn_id, session?.state, session?.speaker_id, user?.id, readSpeechActivity, sessionAction, reportRoomError]);
  useEffect(() => {
    if (!room?.guided_session || room.status !== 'active' || !isHost) return;
    let running = false;
    const tick = async () => {
      if (running) return; running = true;
      const state = current.current, speech = state.audio.getSpeechActivity();
      if (isLoungeFreeStage(state.session) && (busy.current || state.audio.aiSpeaking || state.audio.speakers.length || speech.recording || speech.transcribing || Date.now() - speech.lastVoiceAt < 1500)) { running = false; return; }
      try { await sessionAction('tick'); } catch (err) { if (mounted.current) setError(errorText(err)); } finally { running = false; }
    };
    const kickoff = setTimeout(() => void tick(), 0);
    const interval = setInterval(() => void tick(), 2000);
    return () => { clearTimeout(kickoff); clearInterval(interval); };
  }, [room?.guided_session, room?.status, isHost, sessionAction]);
  useEffect(() => {
    if (session?.state !== 'speaking' || session.speaker_id !== user?.id) return;
    let previous = readSpeechActivity().voicedMs ?? 0, running = false;
    const turn = session.turn_id;
    const interval = setInterval(() => {
      if (running || current.current.session?.turn_id !== turn) return;
      const voiced = current.current.audio.getSpeechActivity().voicedMs ?? 0;
      const seconds = Math.max(0, Math.min(10, (voiced - previous) / 1000)); previous = voiced;
      running = true;
      void controlLoungeSession(roomId, 'activity', turn, seconds).then(value => {
        if (mounted.current && current.current.session?.turn_id === turn) applySession(value);
      }).catch(err => { if (mounted.current) setError(errorText(err)); }).finally(() => { running = false; });
    }, 5000);
    return () => clearInterval(interval);
  }, [session?.turn_id, session?.state, session?.speaker_id, user?.id, roomId, readSpeechActivity, applySession]);

  // Defer initiation so StrictMode's first effect cleanup never starts a connection.
  useEffect(() => {
    if (!user || !room || ended || incomingFailure || autoConnectAttempted.current || isLoungeChatRoom(room)) return;
    const timer = setTimeout(() => { autoConnectAttempted.current = true; void connectAudio(); }, 0);
    return () => clearTimeout(timer);
  }, [user, room, ended, connectAudio, incomingFailure]);
  useEffect(() => {
    if (!audio.connected || ended || greetingPending || (scheduledLesson && ringing) || incomingFailure || autoMicAttempted.current) return;
    const timer = setTimeout(() => {
      autoMicAttempted.current = true;
      void prepareMicrophone().finally(() => { if (mounted.current) setMicPrepared(true); });
    }, 0);
    return () => clearTimeout(timer);
  }, [audio.connected, prepareMicrophone, ended, greetingPending, scheduledLesson, ringing, incomingFailure]);
  useEffect(() => {
    // A chat starts at once; a voice talk once the sound and the microphone are ready.
    if (!room || room.capacity !== 1 || room.status !== 'lobby' || !isHost || (!chat && (!audio.connected || !audio.audioReady || !micPrepared)) || autoStartAttempted.current || ended) return;
    const timer = setTimeout(() => {
      autoStartAttempted.current = true; setStarting(true);
      void controlLounge(roomId, 'start').then(refreshAfterMessage).catch(err => { if (mounted.current) setError(errorText(err)); }).finally(() => { if (mounted.current) setStarting(false); });
    }, 0);
    return () => clearTimeout(timer);
  }, [room, roomId, isHost, chat, audio.connected, audio.audioReady, micPrepared, ended, refreshAfterMessage]);

  const hostTurn = useCallback(async (reason: LoungeHostReason, requestKind?: LoungeHelpKind, callStart = false, chained?: ReadableStream<Uint8Array>) => {
    // A reply the transcription request already started (a call): the waits for the member to finish and for the
    // transcript to settle are over, so only whether it can still be played is checked; if not, it is dropped (the
    // reply stays in the conversation).
    const drop = () => { if (chained) void chained.cancel().catch(() => {}); };
    const state = current.current;
    if (incomingRing && endingIncoming.current) { drop(); return; }
    if (state.room && state.restrictedIds.includes(state.room.host_id)) { drop(); return; }
    const speech = state.audio.getSpeechActivity();
    const chatTurn = isLoungeChatRoom(state.room);
    if (busy.current || (!chained && (transcribing.current || speech.transcribing)) || !state.isHost || (!chatTurn && (!state.audio.connected || !state.audio.audioReady)) || state.room?.status !== 'active' || state.audio.aiSpeaking || state.audio.speakers.length || speech.recording) { drop(); return; }
    if (!chained && state.room.capacity === 1 && !chatTurn && (Date.now() - Math.max(lastActivity.current, speech.lastVoiceAt) < loungeSoloTiming.endOfTurnMs || Date.now() - inputReadyAt.current < loungeSoloTiming.settleAfterTranscriptMs || Date.now() - lastHostEnded.current < loungeSoloTiming.afterAiMs)) return;
    if (state.room.guided_session && !['ready', 'free'].includes(state.session?.state ?? '')) { drop(); return; }
    if (state.room.study_required && !state.room.topic_study) { drop(); return; }
    if (!chained && Date.now() - lastAttempt.current < loungeHostCooldownMs(state.room.capacity, chatTurn)) return;
    const requestAt = state.room.moderator_requested_at;
    const newRequest = reason === 'requested' && (!requestAt || requestAt !== lastModeratorRequest.current);
    if (newRequest) { hostBlocked.current = false; audioBlocked.current = false; nextHostAttempt.current = 0; lastModeratorRequest.current = requestAt ?? null; }
    // One to one, something new from the member asks again at once, even after an error that stopped the AI or set a
    // wait: on 2026-10-23 one failed reply left a chat unanswered, message after message, until the page was reloaded.
    const latestHuman = state.messages.filter(message => message.kind === 'human').at(-1)?.id ?? 0;
    if (state.room.capacity === 1 && (hostBlocked.current || nextHostAttempt.current) && latestHuman > failedAtMessage.current) { hostBlocked.current = false; nextHostAttempt.current = 0; }
    if (!chained && (hostBlocked.current || Date.now() < nextHostAttempt.current)) return;
    if (chained && hostBlocked.current) { drop(); return; }
    busy.current = true; lastAttempt.current = Date.now(); setPending(true);
    const controller = new AbortController(); hostRequest.current = controller;
    const started = performance.now(), requestedAt = Date.now();
    // Unprompted speech yields to people: if anyone starts talking, it is dropped instead of waiting.
    const unprompted = reason === 'silence';
    let spoke = false, released = false, shownAt = 0;
    // Ends this turn for the page. A chat ends it once the reply is saved, while the stream goes on with the photo.
    const release = () => {
      if (released) return;
      released = true; if (callStart) stopRingback();
      if (spoke) lastHostEnded.current = Date.now(); if (hostRequest.current === controller) hostRequest.current = null; busy.current = false; if (mounted.current) { setPending(false); if (chatTurn) setChatHostText(''); }
    };
    try {
      const kind = reason === 'requested' ? requestKind ?? state.room.moderator_request_kind ?? undefined : undefined;
      // A voice reply speaks with the engine the member chose (none chosen: the character's own).
      const response = chained ? { stream: chained } : await requestLoungeHost(roomId, reason, controller.signal, kind, undefined, callStart);
      if (!mounted.current || controller.signal.aborted) { await response.stream?.cancel(); return; }
      if (response.stream && chatTurn) {
        // A chat reply is text only: show it as soon as it arrives, then reload the room once it is saved.
        for await (const event of readLoungeStream(response.stream, controller.signal)) {
          // The photo is made separately (it takes longer than the reply) and appears in the conversation when ready.
          if (event.type === 'photo') { if (mounted.current) void photoRequest.current(event.asked ? 'request' : 'character', event.scene); continue; }
          // The relationship saved after the reply: the status card moves and shows what the member's message changed.
          if (event.type === 'relationship') {
            if (mounted.current) { setRelationship(previous => ({ ...event.relationship, remembered: previous?.remembered })); setRelationshipChange({ ...event.change, id: Date.now() }); }
            continue;
          }
          // The story saved after the reply: the choices it put to the member show at once, not at the room's next reload.
          if (event.type === 'story') {
            if (mounted.current && activeRoomId.current === roomId) setRoom(previous => previous && previous.id === roomId ? { ...previous, story_state: event.state } : previous);
            continue;
          }
          // The sentence as it is being written: it starts typing out right away.
          if (event.type === 'text') {
            if (!shownAt) { shownAt = performance.now(); console.info(`[Lounge latency] ${JSON.stringify({ firstTextMs: Math.round(shownAt - started) })}`); }
            if (mounted.current) { setChatHostText(event.text); setPending(false); }
            continue;
          }
          // Saved: the room is reloaded with the reply and the next message can be answered, while the summary and
          // relationship are still being written after it.
          if (event.type === 'saved') {
            quietFailures.current = 0; setError('');
            if (mounted.current) await refreshAfterMessage();
            console.info(`[Lounge latency] ${JSON.stringify({ savedMs: Math.round(performance.now() - started) })}`);
            release(); continue;
          }
          if (event.type !== 'host' || !mounted.current) continue;
          quietFailures.current = 0; setError('');
          spoke = true; setChatHostText(event.text); setPending(false);
          console.info(`[Lounge latency] ${JSON.stringify({ ...event.timings, textDoneMs: Math.round(performance.now() - started) })}`);
        }
        if (mounted.current && !released) await refreshAfterMessage();
      } else if (response.stream) {
        const guided = state.room.guided_session;
        const canWaitForAudio = () => {
          const latest = current.current, activity = latest.audio.getSpeechActivity();
          return mounted.current && !controller.signal.aborted && latest.audio.connected && !latest.restrictedIds.includes(latest.room?.host_id ?? '') && latest.room?.status === 'active'
            && (!guided || (latest.session?.turn_id === state.session?.turn_id && ['ready','free'].includes(latest.session?.state ?? '')))
            && !(unprompted && (latest.audio.speakers.length || activity.recording || Math.max(lastActivity.current, activity.lastVoiceAt) > requestedAt));
        };
        if (!canWaitForAudio()) { await response.stream.cancel(); return; }
        let timings: Record<string, number> = {};
        await current.current.audio.playHostStream(response.stream, () => {
          quietFailures.current = 0; setError('');
          spoke = true; stopRingback();
          if (callStart) {
            callPlaced.current = false;
            if (incomingRing) { setRinging(false); incomingFirstAudio(false); }
          }
          if (mounted.current) setPending(false);
          console.info(`[Lounge latency] ${JSON.stringify({ ...timings, firstAudioMs: Math.round(performance.now() - started) })}`);
        }, value => { timings = value; }, () => {
          const latest = current.current, activity = latest.audio.getSpeechActivity();
          return !controller.signal.aborted && !latest.audio.speakers.length && !activity.recording && !activity.transcribing && latest.room?.status === 'active' && (!latest.room.guided_session || (latest.session?.turn_id === state.session?.turn_id && ['ready','free'].includes(latest.session?.state ?? ''))) && Date.now() - Math.max(lastActivity.current, activity.lastVoiceAt) >= (latest.room.capacity === 1 ? loungeSoloTiming.endOfTurnMs : 2000);
        }, canWaitForAudio);
        if (mounted.current) await refreshAfterMessage();
      }
      // One to one the words are in the conversation already; a missing voice is not worth a notice there.
      if (response.audioError && !(state.room.capacity === 1 && !state.room.space_id)) setError('사회자 음성을 준비하지 못했어요. 대화 기록에서 사회자의 말을 확인해 주세요.');
      if (response.audio && !current.current.audio.speakers.length && current.current.room?.status === 'active') { spoke = true; await current.current.audio.playHost(response.audio); }
    } catch (err) {
      // After the reply was saved, a broken stream only loses the photo; the conversation has moved on.
      if (controller.signal.aborted || released) return;
      // The voice was refused (a guest's trial or the month's allowance used, no voice set up) after the reply was saved: the
      // conversation goes on as a chat, with the reason shown, instead of the AI being held back as after a failure.
      if (err instanceof LoungeApiError && ['lounge_speech_allowance', 'lounge_speech_not_configured'].includes(err.code ?? '')) {
        hostBlocked.current = false; nextHostAttempt.current = 0;
        if (incomingRing) {
          if (mounted.current) setIncomingFailure(errorText(err));
          await disconnectLoungeCall(incomingRing, roomId, answerAttempt).catch(() => {});
          return;
        }
        if (current.current.room && !isLoungeChatRoom(current.current.room)) await setLoungeVoice(roomId, false).catch(() => {});
        if (mounted.current) { setError(errorText(err)); await refreshAfterMessage().catch(() => {}); }
        return;
      }
      console.warn('[Lounge host] turn failed', { reason, code: err instanceof LoungeApiError ? err.code : undefined, message: err instanceof Error ? err.message.slice(0, 120) : String(err) });
      if (err instanceof LoungeApiError) {
        hostBlocked.current = !err.retryable;
        nextHostAttempt.current = Date.now() + Math.max(3, err.retryAfterSeconds) * 1000;
        failedAtMessage.current = current.current.messages.filter(message => message.kind === 'human').at(-1)?.id ?? 0;
      }
      // A chat whose connection dropped while the reply was being written: the server finishes and saves the reply
      // anyway, and the room's refresh shows it. The page waits for it quietly instead of showing an error.
      if (chatTurn && err instanceof LoungeApiError && ['lounge_stream_interrupted', 'lounge_network_error'].includes(err.code ?? '')) {
        hostBlocked.current = false; nextHostAttempt.current = Date.now() + 20_000;
        quietFailures.current++;
        return;
      }
      // One to one (a chat or a call), a failure that passes on its own is not shown: a crashed or slow server instance
      // ("internal error", a bare 500 on 2026-10-29), a reply or a voice that came late. The page asks again a little
      // later, 3 s, then 6, 12, up to 30, while the member's message is unanswered. Only what the member must act on
      // (sound off, session over, an allowance used up, credits gone) is still said. Repeated failures and timeouts
      // stay quiet too: they are recorded above, never announced as a stopped moderator or a slow server.
      const solo = current.current.room?.capacity === 1 && !current.current.room.space_id;
      if (solo && (!(err instanceof LoungeApiError) || (err.retryable && err.code !== 'lounge_audio_not_ready'))) {
        hostBlocked.current = false;
        nextHostAttempt.current = Date.now() + Math.min(30, 3 * 2 ** quietFailures.current) * 1000;
        quietFailures.current++;
        return;
      }
      // People kept talking, so the AI stayed quiet; only an explicit request needs to hear about it.
      const yielded = err instanceof LoungeApiError && err.code === 'lounge_audio_deferred' && reason !== 'requested';
      if (mounted.current && !yielded) {
        if (incomingRing && callStart && loungeStartsScheduledLesson(state.room.host_persona)) {
          setIncomingFailure(errorText(err));
          incomingCallEnded();
          void disconnectLoungeCall(incomingRing, roomId, answerAttempt).catch(() => {});
        } else setError(errorText(err));
      }
    }
    finally { release(); }
  }, [roomId, refreshAfterMessage, answerAttempt, incomingFirstAudio, incomingRing, stopRingback]);
  useEffect(() => { answerNow.current = () => hostTurn('followup'); answerChained.current = stream => hostTurn('followup', undefined, false, stream); }, [hostTurn]);
  // The member's own one-to-one chat: a message can be written again, read aloud or gone back to (LoungeMessageActions, 2026-11-20).
  const ownChat = Boolean(chat && user && !user.isAnonymous && viewRoom && viewRoom.capacity === 1 && !viewRoom.space_id && viewRoom.host_id === user.id);
  const reloadAfterRewind = useCallback(async () => {
    await refreshAfterMessage().catch(() => { /* The next reload of the room shows it. */ });
    // Photos sent after the point gone back to have left the chat.
    if (photoRoom) void loadLoungeRoomPhotos(roomId).then(list => { if (mounted.current) setPhotos(list); }).catch(() => { /* The conversation works without its photos. */ });
  }, [refreshAfterMessage, photoRoom, roomId]);
  const messageActions = useMemo<LoungeMessageActionHandlers | undefined>(() => ownChat ? {
    rewind: Boolean(viewRoom?.companion_chat),
    voice: id => loadLoungeMessageVoice(roomId, id),
    usage: async () => (await loadLoungeMessageVoiceUsage(roomId)).usage,
    goBack: async id => { const result = await rewindLoungeChat(roomId, id); await reloadAfterRewind(); return result.from; },
    // The last reply goes, and the character answers again from where it was before it: the member's message, or the opening.
    regenerate: async id => {
      const result = await rewindLoungeChat(roomId, id, true);
      await reloadAfterRewind();
      const last = current.current.messages.filter(message => message.kind === 'host' || message.kind === 'human').at(-1);
      lastAttempt.current = 0; hostBlocked.current = false; nextHostAttempt.current = 0;
      void hostTurn(last?.kind === 'human' ? 'followup' : 'opening');
      return result.from;
    },
  } : undefined, [ownChat, viewRoom?.companion_chat, roomId, reloadAfterRewind, hostTurn]);
  useEffect(() => {
    const poll = () => {
      // The prologue is still on screen: the story has not started yet.
      if (storyIntroOpen.current || greetingPending || incomingFailure) return;
      const state = current.current;
      const speech = state.audio.getSpeechActivity();
      // A chat answers each message and greets once; there is no voice to wait for.
      if (state.isHost && isLoungeChatRoom(state.room)) {
        const reason = nextLoungeHostReason(state.room!, state.messages, Date.now(), lastActivity.current, lastAttempt.current, lastHostEnded.current, inputReadyAt.current, memberSpeaksFirst.current);
        if (reason === 'opening' || reason === 'followup') void hostTurn(reason);
        return;
      }
      if (!state.isHost || !state.room || !state.audio.connected || !state.audio.audioReady || speech.recording || speech.transcribing || state.audio.aiSpeaking || state.audio.speakers.length) return;
      // The scheduled lesson speaks as soon as playback is ready. Its first exercise needs no microphone input.
      if (scheduledLesson && callPlaced.current) { void hostTurn('opening', undefined, true); return; }
      if (!micPrepared) return;
      if (state.room.guided_session) {
        if (!state.session || !['ready','free'].includes(state.session.state)) return;
        // Scheduled speech is limited to the greeting, the first topic and the closing.
        const scheduled = loungeSessionHostReason(state.session);
        if (scheduled) void hostTurn(scheduled);
        else if (state.room.moderator_requested_at) void hostTurn('requested');
        else if (isLoungeFreeStage(state.session)) {
          const reason = nextLoungeHostReason(state.room, state.messages, Date.now(), Math.max(lastActivity.current, speech.lastVoiceAt), lastAttempt.current, lastHostEnded.current, inputReadyAt.current);
          if (reason === 'silence') void hostTurn(reason);
        }
        return;
      }
      // A call just placed from the chat: the character answers the phone first. A conversation that has not begun opens
      // as before.
      // It stays asked for until the greeting is spoken (a failed first try is tried again), and is dropped once the member has spoken.
      const conversation = incomingRing ? state.messages.filter(message => message.id > incomingMessageStart.current) : state.messages;
      if (callPlaced.current && state.room.capacity === 1) {
        if (conversation.at(-1)?.kind === 'human') { callPlaced.current = false; if (incomingRing) setRinging(false); }
        else { void hostTurn('opening', undefined, true); return; }
      }
      const reason = nextLoungeHostReason(state.room, conversation, Date.now(), Math.max(lastActivity.current, speech.lastVoiceAt), lastAttempt.current, lastHostEnded.current, inputReadyAt.current, memberSpeaksFirst.current);
      // A one-to-one voice room that opens by itself (no chat before it) is answered as a phone call too.
      if (reason) void hostTurn(reason, undefined, reason === 'opening' && state.room.capacity === 1 && !state.room.space_id);
    };
    if (scheduledLesson && callPlaced.current) poll();
    const interval = setInterval(poll, viewRoom?.capacity === 1 ? loungeSoloTiming.pollMs : room?.guided_session ? 500 : 3000);
    return () => clearInterval(interval);
  }, [hostTurn, viewRoom?.capacity, room?.guided_session, micPrepared, greetingPending, incomingFailure, incomingRing, scheduledLesson, audio.connected, audio.audioReady]);
  const latestHostMessage = messages.filter(message => message.kind === 'host').at(-1)?.id;
  // In a group the AI rarely speaks; the panel also refreshes after your own words (reviewed and scored in the background).
  const ownMessages = messages.filter(message => message.user_id === user?.id).length;
  const aiSpeaking = audio.aiSpeaking;
  useEffect(() => {
    if (!relationshipHost || aiSpeaking) return;
    let cancelled = false;
    void loadLoungeRelationship(roomId).then(result => { if (!cancelled && mounted.current) setRelationship(result.enabled ? result.relationship ?? null : null); }).catch(() => { /* The relationship panel is optional. */ });
    return () => { cancelled = true; };
  }, [roomId, relationshipHost, latestHostMessage, ownMessages, aiSpeaking]);
  // What is left of each premium voice this month, for the voice picker: read again after each reply (it was spent on it).
  const speechPicker = Boolean(viewRoom && viewRoom.capacity === 1 && !viewRoom.space_id && viewRoom.host_id === user?.id);
  const latestSpeechHost = latestHostMessage;
  useEffect(() => {
    if (!speechPicker || aiSpeaking) return;
    let cancelled = false;
    void loadLoungeSpeechUsage(roomId).then(result => { if (!cancelled && mounted.current) { setSpeechUsage(result.engines); setCallUsage(result.call ? { ...result.call, at: Date.now() } : null); } }).catch(() => { /* The picker shows the engines without amounts. */ });
    return () => { cancelled = true; };
  }, [roomId, speechPicker, latestSpeechHost, aiSpeaking]);
  // The call is timed by the server: a tick every 30 seconds while the member's voice call is connected (the first one
  // starts the clock). The server adds the time since the last tick, so the minutes shown are the minutes spent.
  // It starts when the character answers (the ringing is over), not when the line is connected.
  const callTiming = speechPicker && !chat && audio.connected && !ringing && !incomingFailure && viewRoom?.status === 'active';
  useEffect(() => {
    if (!callTiming) return;
    let first = newCall.current, stopped = false;
    newCall.current = false;
    const tick = () => { callTicked.current = true; void tickLoungeCall(roomId, first).then(result => { if (!stopped && mounted.current && result.call) setCallUsage({ ...result.call, at: Date.now() }); }).catch(() => { /* A missed tick is only a few seconds not counted. */ }); first = false; };
    tick();
    const timer = window.setInterval(tick, 30_000);
    return () => { stopped = true; window.clearInterval(timer); if (!endingIncoming.current) void tickLoungeCall(roomId).catch(() => {}); };
  }, [roomId, callTiming]);
  const askModerator = async (kind: Exclude<LoungeHelpKind, 'direct'>) => {
    if (current.current.room?.capacity === 1) { await hostTurn('requested', kind); return; }
    try { await requestLoungeModerator(roomId, kind); await refreshAfterMessage(); }
    catch (err) { if (mounted.current) setError(errorText(err)); }
  };
  const chooseTopic = async (topic: string, source: 'ai' | 'member') => {
    await setLoungeTopic(roomId, topic, source);
    await refreshAfterMessage();
    // The character opens the new topic: at once when alone, at the next pause in a group.
    void askModerator('topic');
  };
  const action = async (kind: 'start' | 'leave') => {
    // A one-to-one conversation is kept, like a messenger chat: leaving goes back to the list (a call is put down first).
    if (kind === 'leave' && room?.capacity === 1 && !room.space_id) {
      if (!isLoungeChatRoom(room)) await setLoungeVoice(roomId, false).catch(() => {});
      audio.disconnect(); navigate('/lounge/chats'); return;
    }
    try { setError(''); await controlLounge(roomId, kind); if (kind === 'leave') { audio.disconnect(); navigate('/', user && !user.isAnonymous && room && room.capacity > 1 ? { state: { afterTalk: roomId } } : undefined); } else { const state = await loadLounge(roomId); setRoom(state.room); } }
    catch (err) { setError(errorText(err)); }
  };
  // After picking up, open the actual room. Do not mount a second call screen while the room loads.
  if (incomingRing && (!incomingAccepted || !room || !user || (chat && (scheduledLesson || !isLoungeTutor(room.host_persona))) || ended || incomingFailure)) {
    const failure = incomingFailure || (!user || user.isAnonymous ? '로그인한 계정에서 전화를 받을 수 있어요.' : (chat && incomingAccepted) || ended ? '통화가 종료됐어요.' : error);
    return <main className="lounge-join-gate">
      {failure ? <p className="lounge-error" role="alert">{failure}</p> : <p role="status"><LoaderCircle size={16} className="lounge-spin" aria-hidden="true" /> 연결 중…</p>}
      <button className="lounge-preview-button" type="button" onClick={leaveIncomingCall}>{failure ? '대화방으로 돌아가기' : '취소'}</button>
    </main>;
  }
  if (!user) return <main className="lounge-join-gate"><span>☕</span><h1>친구들과 가볍게 이야기해요.</h1><p>이름을 준비하고 대화방에 들어갈게요.</p><button className="lounge-primary" type="button" onClick={() => { void onGuestRequest().catch(err => setError(errorText(err))); }}>게스트로 참여하기 <ArrowRight size={17} /></button><button className="lounge-preview-button" type="button" onClick={onLoginRequest}>로그인해서 참여하기</button>{error && <p className="lounge-error" role="alert">{error}</p>}</main>;
  if (!room) return <main className="lounge-join-gate"><Coffee size={42} /><h1>{error ? '대화방을 확인해 주세요' : '친구들의 자리를 준비해요…'}</h1>{error && <><p className="lounge-error" role="alert">{error}</p><button type="button" className="lounge-preview-button" onClick={() => { setError(''); setRetry(value => value + 1); }}><RefreshCw size={16} /> 다시 확인하기</button><Link to="/">라운지로 돌아가기</Link></>}</main>;
  if (isLoungeWithdrawnHost(room.host_persona)) return <main className="lounge-join-gate"><Coffee size={42} /><h1>지금은 만날 수 없는 캐릭터예요</h1><p>이 캐릭터와의 대화는 서비스에서 내려갔어요.</p><Link to="/">라운지로 돌아가기</Link></main>;
  if (customCharacter.missing) return <main className="lounge-join-gate"><Coffee size={42} /><h1>이 캐릭터를 찾을 수 없어요</h1><p>만든 사람이 지웠거나 더는 공개되지 않은 캐릭터예요.</p><Link to="/">라운지로 돌아가기</Link></main>;
  if (!customCharacter.ready) return <main className="lounge-join-gate"><LoaderCircle size={32} className="lounge-spin" /><h1>대화 상대를 불러오는 중…</h1></main>;
  const remaining = room.expires_at ? Math.max(0, Math.ceil((Date.parse(room.expires_at) - clock) / 1000)) : 3600;
  const present = loungePresentMembers(members, clock).length;
  const ownRestriction = members.find(member => member.user_id === user.id)?.speaking_restricted_until;
  // In a place the owner (who opened the room) sets the topic and the character; everyone else sees them.
  const topicPicker: LoungeTopicPickerProps | undefined = room.space_id ? {
    topic: room.topic_source ? room.topic : null, source: room.topic_source ?? null, setBy: room.topic_set_by ?? null, suggestions: room.topic_suggestions ?? null,
    hostName: getLoungeHost(room.host_persona).name, disabled: ended || Date.parse(ownRestriction ?? '') > clock,
    isOwner: room.host_id === user.id, ownerName: members.find(member => member.user_id === room.host_id)?.nickname ?? null, hostId: room.host_persona,
    onSuggest: async () => { await suggestLoungeTopics(roomId); await refreshAfterMessage(); }, onSet: chooseTopic,
    onHostChange: async persona => { await setLoungePersona(roomId, persona); await refreshAfterMessage(); },
  } : undefined;
  const seats = members.map(member => {
    const voice = audio.participants.find(participant => participant.id === member.user_id);
    return { ...(voice ?? voiceProfiles.current.get(member.user_id)), id: member.user_id, name: member.nickname, muted: voice?.muted ?? true };
  });
  // Only the owner of a one-to-one room chooses its model, and only once the database knows the setting.
  const modelChoice = room.capacity === 1 && !room.space_id && room.host_id === user.id && room.ai_model !== undefined;
  const startEpisode = () => {
    if (!storyState) return;
    storyIntroOpen.current = false; setEpisodeShown(storyState.episode);
    try { sessionStorage.setItem(`lounge.episodeShown.${roomId}`, String(storyState.episode)); } catch { /* the episode opens all the same */ }
    void hostTurn('opening');
  };
  const startStory = () => {
    storyIntroOpen.current = false; setStoryStarted(true);
    try { sessionStorage.setItem(`lounge.storyStarted.${roomId}`, '1'); } catch { /* the story starts all the same */ }
  };
  const storyTheme = getLoungeTheme(loungeRoomSceneTheme({ ...room, background: null }));
  // A new episode opens over the background found for it, once there is one.
  const episodeScene = background && background.episode === sceneEpisode && !background.blank ? background : null;
  const episodeImage = episodeScene?.image ? backgroundUrl ?? storyTheme.image : episodeScene?.theme ? getLoungeTheme(episodeScene.theme).image : storyTheme.image;
  const ownRoom = room.capacity === 1 && !room.space_id && room.host_id === user.id;
  const chatSettings = ownRoom && !user.isAnonymous && chat;
  const backgroundPicker = ownRoom && !user.isAnonymous ? <LoungeBackgroundPicker current={background} ownTheme={storyTheme.id} {...(chatSettings ? { open: backgroundOpen, onOpenChange: setBackgroundOpen } : {})}
    onPick={async choice => {
      // The conversation's own place is saved as a pick too, so a story does not change it again in the same episode.
      const picked = choice ?? { theme: storyTheme.id };
      const episodeNumber = storyState ? storyState.episode + 1 : undefined;
      // The pick shows at once. One that could not be saved goes back and says so: left on screen alone, the room reloaded with the
      // old background a moment later and the pick seemed to undo itself.
      const before = background;
      if (!('scene' in picked)) keepBackground({ ...picked, ...(episodeNumber ? { episode: episodeNumber } : {}) });
      try {
        const saved = await chooseLoungeRoomBackground(roomId, picked, episodeNumber);
        // What the database kept, with the time it was picked (the follow lets an explicit move after it through).
        const kept = readLoungeRoomBackground(saved);
        if (kept || 'scene' in picked) keepBackground(kept);
      } catch (err) {
        if (!('scene' in picked)) keepBackground(before);
        throw err;
      }
    }}
    onMatch={async () => { keepBackground(readLoungeRoomBackground((await matchLoungeSceneBackground(roomId)).background) ?? background); }}
    onMake={async prompt => { const made = await makeLoungeRoomBackground(roomId, prompt); keepBackground({ image: made.image, ...(made.scene ? { scene: made.scene } : {}), prompt: made.prompt, ...(storyState ? { episode: storyState.episode + 1 } : {}) }); }} /> : undefined;
  const episode = storyState ? loungeStoryEpisodeAt(storyEpisodes, storyState) : undefined;
  const characterName = getLoungeCharacter(room.host_persona)?.name ?? getLoungeHost(room.host_persona).name;
  const settingsItems: LoungeSettingsItem[] | undefined = chatSettings ? [
    ...(callsAllowed ? [{ key: 'calls', icon: <Phone size={16} />, label: '예약 전화', hint: '정한 시간에 전화를 받아요', onSelect: () => setCallsOpen(true) }] : []),
    { key: 'background', icon: <ImageIcon size={16} />, label: '배경', onSelect: () => setBackgroundOpen(true) },
    ...(photoRoom ? [{ key: 'gallery', icon: <Camera size={16} />, label: '갤러리', hint: '캐릭터가 보낸 사진을 모아 보고 지워요', onSelect: () => setGalleryOpen(true) }] : []),
    ...(getRelationshipConfig(room.host_persona) ? [{ key: 'memory', icon: <BookHeart size={16} />, label: '기억', hint: '기억·중요한 순간·관계의 흐름', onSelect: () => setMemoryOpen(true) }] : []),
  ] : undefined;
  const innerVoiceChoice = chatSettings ? <LoungeSettingsChoice title="속마음" value={innerVoice} onChange={value => { const next = value === 'off' ? 'off' : 'on'; setInnerVoice(next); saveLoungeInnerVoice(next); }}
    options={[{ value: 'on', label: '보기', hint: '대사 아래에 캐릭터의 속마음이 보여요' }, { value: 'off', label: '숨기기', hint: '속마음 대신 말과 행동에 마음이 묻어나요' }]} /> : null;
  // The member's switch for the background following the scene (default on); a background they pick by hand turns it off.
  const sceneAutoChoice = chatSettings && !storyState ? <LoungeSettingsChoice title="배경 자동 전환" busy={sceneAutoBusy} value={loungeSceneAutoOn(room.background) ? 'on' : 'off'}
    onChange={async value => {
      if (sceneAutoBusy) return;
      setSceneAutoBusy(true);
      try { const result = await setLoungeSceneAuto(roomId, value === 'on'); setRoom(previous => previous ? { ...previous, background: result.background as typeof previous.background } : previous); keepBackground(readLoungeRoomBackground(result.background)); }
      catch (err) { setError(errorText(err)); }
      finally { setSceneAutoBusy(false); }
    }}
    options={[{ value: 'on', label: '켜기', hint: '대화 속 장소가 바뀌면 배경도 따라 바뀌어요. 직접 고른 배경은 다른 곳으로 옮겨 갈 때까지 유지돼요' }, { value: 'off', label: '끄기', hint: '배경을 지금 그대로 두어요' }]} /> : null;
  // The persona is chosen before a conversation starts, on the character's page; it is not changed during one (2026-12-02, by the owner).
  const settingsChoices = innerVoiceChoice || sceneAutoChoice ? <>{innerVoiceChoice}{sceneAutoChoice}</> : undefined;
  return <>{callsOpen && <LoungeCallScheduleSheet characterId={room.host_persona} name={characterName} onClose={() => setCallsOpen(false)} />}{photoPromptOpen && photoRoom && <LoungePhotoRequestSheet name={getLoungeCharacter(room.host_persona)?.name ?? getLoungeHost(room.host_persona).name} left={photoUsage ? Math.max(0, photoUsage.daily - photoUsage.used) : undefined} onClose={() => setPhotoPromptOpen(false)} onSubmit={text => { setPhotoPromptOpen(false); void requestPhoto('request', text || undefined); }} />}{galleryOpen && photoRoom && <LoungePhotoGallerySheet characterId={room.host_persona} name={getLoungeCharacter(room.host_persona)?.name ?? getLoungeHost(room.host_persona).name} onClose={() => setGalleryOpen(false)} onDeleted={id => setPhotos(list => list.filter(photo => photo.id !== id))} />}{memoryOpen && <LoungeMemorySheet roomId={roomId} characterId={room.host_persona} characterName={getLoungeCharacter(room.host_persona)?.name ?? getLoungeHost(room.host_persona).name} onClose={() => setMemoryOpen(false)} />}{episodeIntro && room.scenario && episode && <LoungeStoryIntro scenario={{ ...room.scenario, title: `${episode.number}화 · ${episode.title}`, prologue: episode.opening || episode.scene }} kicker={`${room.scenario.title} ${episode.number}화`} startLabel={`${episode.number}화 시작하기`} characterName={getLoungeCharacter(room.host_persona)?.name ?? getLoungeHost(room.host_persona).name} portrait={getLoungeHost(room.host_persona).portrait} image={episodeImage} accent={storyTheme.accent} memberName={members.find(member => member.user_id === user.id)?.nickname ?? user.nickname} onStart={startEpisode} />}
  {storyIntro && roomScenario && <LoungeStoryIntro scenario={roomScenario} characterName={getLoungeCharacter(room.host_persona)?.name ?? getLoungeHost(room.host_persona).name} portrait={getLoungeHost(room.host_persona).portrait} image={storyTheme.image} accent={storyTheme.accent} memberName={members.find(member => member.user_id === user.id)?.nickname ?? user.nickname} onStart={startStory} />}
  <RoomView lessonTutor={isLoungeTutor(room.host_persona) ? getLoungeCharacter(room.host_persona)?.name ?? '튜터' : undefined} lessonRoomId={room.id} chatModels={isLoungeTutor(room.host_persona) ? loungeLessonChatModels : undefined} lessonState={isLoungeTutor(room.host_persona) || isLoungeTrainer(room.host_persona) || loungeClassKindOf(room.host_persona) ? room.story_state : undefined} trainingKind={loungeTrainingKindOf(room.host_persona)} classKind={loungeClassKindOf(room.host_persona)} classTrip={loungeClassTrip(room.host_persona)} messageActions={messageActions} callUsage={callUsage} ringing={ringing} settingsItems={settingsItems} settingsChoices={settingsChoices} innerVoice={innerVoice === 'on'} scenario={roomScenario} storyProgress={storyState && roomScenario ? <LoungeStoryProgress title={roomScenario.title} episodes={storyEpisodes} state={storyState} /> : undefined} storyChoice={storyState && isHost ? loungeStoryChoices(storyEpisodes, storyState) : undefined} consult={isHost && isLoungeConsultRoom(room.scenario?.id, room.host_persona) ? readLoungeConsultState(room.story_state) : null} chatModel={getLoungeChatModel(loungeRoomChatModelId(room.ai_model, isLoungeTutor(room.host_persona))).id} onModelChange={modelChoice ? model => void changeModel(model) : undefined} speechEngine={spokenEngine} speechUsage={speechUsage} modelBusy={modelBusy} photos={photoRoom ? photos : undefined} photoPending={photoPending} photosLeft={photoUsage ? photoUsage.enabled ? Math.max(0, photoUsage.daily - photoUsage.used) : 0 : null} onPhotoRequest={photoRoom ? () => setPhotoPromptOpen(true) : undefined} chat={chat} chatHostText={chatHostText} onVoiceToggle={incomingRing ? leaveIncomingCall : room.capacity === 1 && !room.space_id && room.host_id === user.id && room.voice_on !== undefined ? () => void toggleVoice() : undefined} voiceBusy={voiceBusy} voiceLocked={soloVoiceOut} roomId={roomId} replySuggest={replySuggest} socialMember={!user.isAnonymous} place={room.space?.name} topicPicker={topicPicker} now={clock} guidedSession={room.guided_session} session={session} sessionNames={Object.fromEntries(members.map(member => [member.user_id, member.nickname]))} onSessionAction={sessionAction} study={room.topic_study} theme={loungeRoomSceneTheme({ ...room, background })} sceneImage={loungeClassBackground(loungeClassKindOf(room.host_persona), room.story_state) ?? (background?.image ? backgroundUrl : null)} sceneBlank={Boolean(background?.blank)} backgroundPicker={backgroundPicker} hostId={room.host_persona} liveHostText={audio.hostText} currentUserId={user.id} topic={room.topic} topicBrief={room.topic_brief} capacity={viewRoom!.capacity} messages={messages} onReleaseRestriction={async targetId => { await releaseLoungeRestriction(roomId, targetId); await refreshAfterMessage(); }} members={seats.map(seat => { const safety = members.find(member => member.user_id === seat.id); return { ...seat, warnings: safety?.moderation_warnings, restrictedUntil: safety?.speaking_restricted_until }; })} speakers={audio.speakers} aiSpeaking={audio.aiSpeaking || greetingSpeaking} pending={pending} status={ended ? 'ended' : room.status} remaining={chat ? '채팅으로 대화 중' : betaCounting && betaSeconds !== null && !betaOut ? `오늘 ${Math.floor(betaSeconds / 60)}:${String(betaSeconds % 60).padStart(2, '0')} 남음` : room.space_id ? `${Math.max(1, present)}명 함께` : room.guided_session ? `약 30분 · ${Math.max(0, Math.floor((clock - Date.parse(room.started_at || new Date(clock).toISOString())) / 60000))}분 함께` : `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`} micOn={audio.micOn} connected={audio.connected} connecting={audio.connecting} audioReady={audio.audioReady} starting={starting || (audio.connected && audio.audioReady && !micPrepared)} isHost={isHost && !room.space_id} error={betaOut ? betaNotice : roomNotice || betaNotice} onConnect={() => { if (!audio.connected) void audio.connect(); else if (!audio.audioReady) audio.enableAudio(); else void action('start'); }} onMic={() => { if (audio.micOn) audio.stopMicrophone(); else void audio.startMicrophone(); }} onAsk={kind => void askModerator(kind)} helpRequested={Boolean(room.moderator_requested_at)} onStart={() => void action('start')} onLeave={() => { if (isHost && !room.space_id && !ended && room.capacity > 1 && !window.confirm('나가면 모두의 대화방이 종료돼요. 대화를 마칠까요?')) return; void action('leave'); }} inviteUrl={`${window.location.origin}/lounge/${roomId}`} relationship={relationship} relationshipChange={relationshipChange} /></>;
}
