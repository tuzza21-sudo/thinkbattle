import { useEffect, useRef, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, AudioLines, BarChart3, BookMarked, BookOpen, Briefcase, Eye, Feather, GraduationCap, Handshake, Landmark, Lock,
  MessageCircle, Mic, Newspaper, Palette, Phone, ShieldCheck, Target, UserRound, Mountain, MapPin } from 'lucide-react';
import { getLoungeHost, loungeCharacterProfiles } from '../lib/lounge';
import { loungeListedCharacters as loungeCharacters } from '../lib/loungeCharacters';
import { loungeFairness, loungePrograms, loungeProgramKind, loungeRecords, loungeStartSteps, loungeTrustItems } from '../lib/loungeIntroContent';
import { callPositioning } from '../lib/seoPositioning';
import './LoungeIntroduction.css';

const bars = [14, 26, 38, 22, 46, 30, 18, 40, 28, 16, 34, 24, 44, 20, 32];

const programIcons: Record<string, ComponentType<{ size?: number }>> = {
  teacher: GraduationCap, interpreter: Landmark, closer: Handshake, trickster: Briefcase, ina: Feather, diplomat: Newspaper,
  guide: MessageCircle, explorer: Mountain, mio: MapPin, velvet: Palette,
};
const recordIcons = [BookMarked, BarChart3, BookOpen];
const trustIcons = [Eye, ShieldCheck, Lock, Target];
const stepIcons = [Target, UserRound, Mic];
const records = loungeRecords.map((item, index) => ({ ...item, icon: recordIcons[index] }));
const fairness = loungeFairness;
const trustItems = loungeTrustItems.map((item, index) => ({ ...item, icon: trustIcons[index] }));
const startSteps = loungeStartSteps.map((item, index) => ({ ...item, icon: stepIcons[index] }));

/** Two of the stories, for the evenings without practice: the companions are still there. */
const stories = [
  { id: 'guide', title: '장밋빛으로 물드는 시간', hook: '이탈리아 소규모 여행 첫날, 공항에서 차량 배차가 꼬였다. 농담만 하던 가이드가 처음으로 단호해졌다.', genre: '여행 · 이야기' },
  { id: 'diplomat', title: '오래된 친구와의 썸', hook: '3년째 금요일 밤마다 앉는 조수석. 오늘은 회색 세단이 따라오고, 그녀가 말끝을 흐린다.', genre: '서스펜스 · 이야기' },
] as const;

/**
 * Adds the `is-in` class to each `.reveal` element once it is near the viewport. The check runs right away, on scroll and
 * on resize rather than only through an observer, so nothing stays hidden if an observer callback never arrives.
 */
function useReveal(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const items = Array.from(root.current?.querySelectorAll<HTMLElement>('.reveal') ?? []);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { items.forEach(item => item.classList.add('is-in')); return; }
    let pending = items.filter(item => !item.classList.contains('is-in'));
    const check = () => {
      const limit = window.innerHeight * 0.92;
      pending = pending.filter(item => { if (item.getBoundingClientRect().top < limit) { item.classList.add('is-in'); return false; } return true; });
      if (!pending.length) { window.removeEventListener('scroll', check); window.removeEventListener('resize', check); }
    };
    check();
    window.addEventListener('scroll', check, { passive: true }); window.addEventListener('resize', check);
    return () => { window.removeEventListener('scroll', check); window.removeEventListener('resize', check); };
  }, [root]);
}

/**
 * The service introduction (rewritten 2026-11-26, by the owner): 사석 as companions for hands-on practice of practical
 * things (English, negotiation, interviews, writing, an Italian culture trip, art history), not a companion chat
 * service; the stories stay as the evenings' other side. The cast is read from the data.
 */
export function LoungeIntroduction() {
  const page = useRef<HTMLElement>(null);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, []);
  useReveal(page);
  const lessonHost = getLoungeHost('interpreter'), callHost = getLoungeHost('closer');
  const nameOf = (id: string) => loungeCharacters.find(character => character.id === id)?.name ?? getLoungeHost(id).name;
  const heroFaces = ['teacher', 'closer', 'trickster'] as const;
  return <main className="lounge-introduction" ref={page}>
    <section className="lounge-intro-hero" aria-labelledby="lounge-intro-title">
      <img className="lounge-intro-hero-photo" src="/lounge/boardroom-v1.webp" alt="" fetchPriority="high" />
      <div className="lounge-intro-hero-shade" aria-hidden="true" />
      <div className="lounge-intro-hero-copy">
        <span className="lounge-intro-kicker"><Phone size={14} /> SASEOK · {callPositioning.name}</span>
        <h1 id="lounge-intro-title">전화 걸어 주는 AI 캐릭터,<br /><em>목소리로 말하고 부딪혀 보는 연습.</em></h1>
        <p>{callPositioning.lead}<br />{callPositioning.scope}<br />{callPositioning.practice}<br />끝나면 무엇이 좋았고 무엇을 고칠지 기록으로 남아요.</p>
        <div className="lounge-intro-actions">
          <Link className="lounge-intro-button primary" to="/">실전 훈련 시작하기 <ArrowRight size={16} /></Link>
          <Link className="lounge-intro-button ghost" to="/lounge/guide">이용 가이드 보기</Link>
        </div>
        <div className="lounge-intro-wave" aria-hidden="true">{bars.map((height, index) => <i key={index} style={{ height, animationDelay: `${index * 0.09}s` }} />)}</div>
      </div>
      <div className="lounge-intro-hero-faces" aria-label="가상의 AI 캐릭터 예시">
        {heroFaces.map((id, index) => { const host = getLoungeHost(id); return <figure key={id} className={`face face-${index}`} style={{ background: host.color }}><img src={host.portrait} alt={`${nameOf(id)} · 가상의 AI 캐릭터`} /><figcaption>{nameOf(id)}</figcaption></figure>; })}
        <span className="lounge-intro-faces-note">가상의 AI 캐릭터 · 합성 이미지</span>
      </div>
    </section>

    <div className="lounge-intro-facts reveal" aria-label="서비스 한눈에 보기">
      <span><strong>직접 말하기</strong><small>정답을 먼저 보여 주지 않아요</small></span>
      <span><strong>실전 상황</strong><small>회의·협상·면접·여행</small></span>
      <span><strong>공정한 판정</strong><small>결과는 규칙과 점수로</small></span>
      <span><strong>성장 기록</strong><small>학습 보드와 결과 리포트</small></span>
    </div>

    <section className="lounge-intro-characters lounge-intro-stories" aria-labelledby="lounge-intro-programs-title">
      <div className="lounge-intro-section-heading reveal"><span className="lounge-intro-number">01 · PRACTICE</span><h2 id="lounge-intro-programs-title">배우고 싶은 것을,<br />그 분야의 사람과 직접.</h2><p>영어·협상·면접은 단계와 결과가 있는 1:1 실전 훈련으로,<br />글쓰기·문화기행·미술사는 과제와 명소, 작품을 골라 배우는 1:1 클래스로 해요.</p></div>
      <div className="lounge-intro-story-grid">
        {loungePrograms.map(program => { const host = getLoungeHost(program.id); const ProgramIcon = programIcons[program.id]; return <Link key={program.id} className="lounge-intro-story reveal" to={`/lounge/characters/${program.id}`} style={{ ['--tint' as string]: host.color }}>
          <img src={host.portrait} alt={`${nameOf(program.id)}, 가상의 AI 캐릭터`} loading="lazy" />
          <div><span><ProgramIcon size={12} /> {program.field} · {nameOf(program.id)}</span><h3>{program.title}</h3><p>{program.text}</p><b>{loungeProgramKind(program.id)} <ArrowRight size={14} /></b></div>
        </Link>; })}
      </div>
    </section>

    <section className="lounge-intro-split" aria-labelledby="lounge-intro-how-lesson">
      <div className="lounge-intro-split-copy reveal">
        <span className="lounge-intro-number">02 · HOW IT WORKS</span>
        <h2 id="lounge-intro-how-lesson">상황은 캐릭터가,<br />말은 내가.</h2>
        <p>사석의 캐릭터는 정답을 알려 주는 선생님이 아니라, 실제 상황의 상대예요. 회의 자리, 협상 테이블, 면접장을 만들어 주고 내가 먼저 말하게 해요. 막히면 한 단계씩만 힌트를 주고, 말한 뒤에는 내 문장을 목표 레벨로 고쳐 줘요.</p>
        <ul className="lounge-intro-points"><li><MessageCircle size={16} /> 상황 제시 → 직접 말하기 → 힌트 → 교정 → 다른 상황에서 다시</li><li><GraduationCap size={16} /> 목표 레벨 B1 초급 · B2 중급 · C1 상급</li><li><Target size={16} /> 내가 고른 목적과 주제(업무, 여행, 연애, 취업…)에 맞춘 장면</li></ul>
      </div>
      <div className="lounge-intro-phone reveal" aria-label="내 영어 다듬기 화면 예시">
        <img src="/lounge/hotel-lounge-night-v1.webp" alt="" />
        <div className="lounge-intro-phone-shade" aria-hidden="true" />
        <div className="lounge-intro-phone-top"><span><i /> LESSON</span><b>비즈니스 영어 · 오늘 2/6</b></div>
        <div className="lounge-intro-chat">
          <div className="bubble host"><img src={lessonHost.portrait} alt="" /><div><small>국제회의 동시통역사 · {nameOf('interpreter')}</small><p>회의에서 상대가 일정 연기를 반대해요. 그 이유는 이해하지만, 그래도 2주가 더 필요하다고 정중하게 말해 볼래요?</p></div></div>
          <div className="bubble me"><div><small>나</small><p>I know your reason, but we need two more weeks.</p></div></div>
          <div className="bubble host"><img src={lessonHost.portrait} alt="" /><div><small>국제회의 동시통역사 · {nameOf('interpreter')}</small><p>뜻은 정확해요. 회의에서는 "I see where you're coming from, but…"이 반대를 훨씬 부드럽게 꺼내 줘요. 이 표현으로 다시 말해 볼까요?</p></div></div>
        </div>
        <span className="lounge-intro-phone-note">화면 구성 예시 · 실제 수업이 아니에요</span>
      </div>
    </section>

    <section className="lounge-intro-bond" aria-labelledby="lounge-intro-fair">
      <div className="lounge-intro-bond-copy reveal">
        <span className="lounge-intro-number">03 · FAIR PRACTICE</span>
        <h2 id="lounge-intro-fair">말로 넘어가 주지 않는,<br />진짜 연습 상대.</h2>
        <p>AI는 보통 사용자 편을 들어요. 그래서 사석의 훈련은 판정과 결과를 AI의 기분이 아니라 규칙과 점수로 정해요. 쉽게 져 주지 않는 상대라서, 연습한 만큼 실전에서 버틸 수 있어요.</p>
        <div className="lounge-intro-remember">{records.map(item => <article key={item.title}><item.icon size={18} /><div><b>{item.title}</b><small>{item.text}</small></div></article>)}</div>
      </div>
      <div className="reveal">
        <div className="lounge-intro-bond-who"><img src={getLoungeHost('closer').portrait} alt="" /><span><b>실전 훈련의 네 가지 약속</b><small>내 영어 다듬기 · 협상 · 면접</small></span></div>
        <ol className="lounge-intro-ladder" aria-label="실전 훈련의 원칙">
          {fairness.map((item, index) => <li key={item.title} style={{ ['--i' as string]: index }}><span className="dot">{index + 1}</span><div><b>{item.title}</b><p>{item.text}</p></div></li>)}
        </ol>
      </div>
    </section>

    <section className="lounge-intro-split lounge-intro-voice" aria-labelledby="lounge-intro-voice-title">
      <div className="lounge-intro-call reveal" aria-label="통화 화면 예시">
        <img src={callHost.portrait} alt="" />
        <div className="lounge-intro-call-shade" aria-hidden="true" />
        <div className="lounge-intro-call-body">
          <span className="lounge-intro-call-state"><i /> 협상 훈련 · 라운드 3/12</span>
          <b>{nameOf('closer')}</b><small>협상 훈련 코치</small>
          <div className="lounge-intro-wave" aria-hidden="true">{bars.slice(0, 11).map((height, index) => <i key={index} style={{ height, animationDelay: `${index * 0.11}s` }} />)}</div>
          <div className="lounge-intro-call-buttons" aria-hidden="true"><span><Mic size={20} /></span><span className="end"><Phone size={20} /></span></div>
        </div>
        <span className="lounge-intro-phone-note">화면 구성 예시</span>
      </div>
      <div className="lounge-intro-split-copy reveal">
        <span className="lounge-intro-number">04 · VOICE PRACTICE</span>
        <h2 id="lounge-intro-voice-title">실전은 말로 하니까,<br />연습도 전화로.</h2>
        <p>내 영어 다듬기도, 협상도, 면접도 전화로 할 수 있어요. 타이핑할 시간 없이 바로 답해야 하는 긴장감까지 그대로 연습해요. 통화가 끝나면 그 내용이 채팅과 기록으로 이어져요.</p>
        <ul className="lounge-intro-points"><li><Phone size={16} /> 정해 둔 시간에 캐릭터가 먼저 거는 예약 전화(지금은 안드로이드 앱 베타테스터에게 열려 있어요)</li><li><Phone size={16} /> 대화방에서 내가 거는, 말하면 바로 대답하는 실시간 통화</li><li><AudioLines size={16} /> 내 영어 다듬기는 영어로 말해도 그대로 알아들어요</li><li><Mic size={16} /> 내 영어 다듬기와 실전 훈련 통화는 테스트 기간 동안 무료예요</li></ul>
      </div>
    </section>

    <section className="lounge-intro-characters" id="characters" aria-labelledby="lounge-intro-cast">
      <div className="lounge-intro-section-heading reveal"><span className="lounge-intro-number">THE EXPERTS</span><h2 id="lounge-intro-cast">분야마다, 그 일을 해 온 사람.</h2><p>통역사, 협상가, 편집자, 기자, 가이드, 아트 디렉터.<br />직업과 경험이 다른 캐릭터들이 각자의 분야로 연습 상대가 되어 줘요.</p></div>
      <div className="lounge-intro-cast-grid">
        {loungeCharacters.map(character => {
          const host = getLoungeHost(character.id), profile = loungeCharacterProfiles[character.id];
          return <Link to={`/lounge/characters/${character.id}`} className="lounge-intro-card reveal" key={character.id} style={{ ['--tint' as string]: host.color }}>
            <div className="lounge-intro-card-photo"><img src={host.portrait} alt={`${character.name}, 가상의 AI 캐릭터`} loading="lazy" /></div>
            <div className="lounge-intro-card-body">
              <span className="job">{character.job}</span>
              <h3>{character.name}</h3>
              <p className="quote">“{character.quote}”</p>
              {profile && <ul>{profile.traits.map(trait => <li key={trait}>{trait}</li>)}</ul>}
            </div>
          </Link>;
        })}
      </div>
      <p className="lounge-intro-fineprint">모든 캐릭터와 사진은 가상의 인물이에요. 실제 인물이나 전문가의 조언을 대신하지 않아요.</p>
    </section>

    <section className="lounge-intro-characters lounge-intro-stories" aria-labelledby="lounge-intro-stories-title">
      <div className="lounge-intro-section-heading reveal"><span className="lounge-intro-number">AFTER PRACTICE</span><h2 id="lounge-intro-stories-title">연습이 끝난 저녁엔, 이야기 속으로.</h2><p>같은 캐릭터들과 이야기를 함께 만들어 가는 대화도 있어요. 훈련과는 따로 진행돼요.</p></div>
      <div className="lounge-intro-story-grid">
        {stories.map(story => { const host = getLoungeHost(story.id); return <Link key={story.id} className="lounge-intro-story reveal" to={`/lounge/characters/${story.id}#stories`} style={{ ['--tint' as string]: host.color }}>
          <img src={host.portrait} alt={`${nameOf(story.id)}, 가상의 AI 캐릭터`} loading="lazy" />
          <div><span>{story.genre} · {nameOf(story.id)}</span><h3>{story.title}</h3><p>{story.hook}</p><b>이 이야기로 시작하기 <ArrowRight size={14} /></b></div>
        </Link>; })}
      </div>
    </section>

    <section className="lounge-intro-trust" aria-labelledby="lounge-intro-trust-title">
      <div className="lounge-intro-section-heading reveal"><span className="lounge-intro-number">FEEL SAFE</span><h2 id="lounge-intro-trust-title">마음 놓고 연습하도록.</h2></div>
      <div className="lounge-intro-trust-grid two">{trustItems.map(item => <article className="reveal" key={item.title}><item.icon size={20} /><h3>{item.title}</h3><p>{item.text}</p></article>)}</div>
    </section>

    <section className="lounge-intro-how" aria-labelledby="lounge-intro-how-title">
      <div className="lounge-intro-section-heading reveal"><span className="lounge-intro-number">GET STARTED</span><h2 id="lounge-intro-how-title">세 걸음이면 첫 연습이에요.</h2></div>
      <ol>{startSteps.map((step, index) => <li className="reveal" key={step.title}><span className="num">0{index + 1}</span><step.icon size={22} /><h3>{step.title}</h3><p>{step.text}</p></li>)}</ol>
    </section>

    <section className="lounge-intro-invitation" aria-labelledby="lounge-intro-invitation-title">
      <img src="/lounge/rooftop-v1.webp" alt="" loading="lazy" />
      <div className="lounge-intro-invitation-shade" aria-hidden="true" />
      <div className="reveal"><span className="lounge-intro-kicker"><Target size={14} /> PRACTICE FOR REAL</span><h2 id="lounge-intro-invitation-title">오늘은,<br />어떤 실전을 연습해 볼까요?</h2><Link className="lounge-intro-button primary" to="/">실전 훈련 시작하기 <ArrowRight size={16} /></Link></div>
    </section>
    <footer className="lounge-intro-footer"><span>사석 · 전화 걸어 주는 AI 캐릭터. AI 캐릭터는 가상의 인물이며 의료·법률·투자·채용 등 전문 조언이나 공인 평가를 제공하지 않아요.</span><Link to="/">홈으로 돌아가기 <ArrowRight size={14} /></Link></footer>
  </main>;
}
