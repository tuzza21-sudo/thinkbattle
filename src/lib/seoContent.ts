import { loungeDogyeomId, loungeDogyeomNotice } from './loungeDogyeom';
import { loungeListedCharacters as loungeCharacters, type LoungeCharacter } from './loungeCharacters';
import { loungeHosts } from './lounge';
import { loungeCallMinutes, loungeFreePlan, loungePhotoMonthly, loungePlans } from './loungePlans';
import { loungeGuideCards } from './loungeGuideContent';
import { loungeFairness, loungePrograms, loungeProgramKind, loungeRecords, loungeStartSteps, loungeTrustItems } from './loungeIntroContent';
import { callPositioning } from './seoPositioning';

/**
 * What search engines and AI answer engines read about the service (2026-11-14): the keyword pages (AI companion, AI call,
 * voice chat, character chat), the home page and one page per character. The browser pages (SeoGuidePage), the tags in
 * the document head (seo.ts) and the static HTML written at build time (scripts/prerender-seo.mjs) all read this file, so
 * the three never say different things. Every figure comes from the code that enforces it (plans, call minutes, photos).
 */
export const SEO_ORIGIN = 'https://saseok.kr';
export const SEO_BRAND = '사석에서';
export const SEO_COMPANY = '대치레드';
export const SEO_EMAIL = 'ask.saseok@gmail.com';

export type SeoFaq = { question: string; answer: string };
export type SeoSection = { heading: string; paragraphs: readonly string[]; bullets?: readonly string[] };
export type SeoGuide = {
  slug: string; path: string; label: string; title: string; description: string; h1: string; lead: string; keywords: readonly string[];
  sections: readonly SeoSection[]; faq: readonly SeoFaq[]; related: readonly string[]; showCast?: boolean;
};

const pro = loungePlans.find(plan => plan.key === 'pro-month')!;
const won = (value: number) => `${value.toLocaleString('ko-KR')}원`;
const castCount = loungeCharacters.length;
const callMinutes = loungeCallMinutes.pro;

/** The line every page says about what the characters are. */
export const seoVirtualNotice = '모든 캐릭터와 사진, 목소리는 AI로 만든 가상의 인물이며 실제 사람이 아닙니다. 사석은 만 18세 이상을 위한 서비스이고, 의학·법률·투자 상담을 대신하지 않습니다.';

const unorderedGuides: readonly SeoGuide[] = [
  {
    slug: 'ai-companion', path: '/ai-companion', label: 'AI 컴패니언',
    title: '사석에서 — 나를 기억하고 가까워지는 AI 캐릭터 대화',
    description: '나를 기억하고 함께한 시간만큼 가까워지는 AI 컴패니언 사석. 캐릭터와 채팅하고 전화로 목소리를 나눠 보세요.',
    h1: 'AI 컴패니언 사석: 어제의 나를 기억하는 대화 상대',
    lead: `${callPositioning.lead} 그 캐릭터들은 질문에 답만 하는 챗봇이 아니라, 지난 대화를 기억하고 함께한 시간만큼 가까워지는 ${castCount}명의 AI 컴패니언이에요.`,
    keywords: ['AI 컴패니언', 'AI 친구', 'AI 캐릭터', '나를 기억하는 AI'],
    sections: [
      {
        heading: 'AI 컴패니언이란 무엇인가요',
        paragraphs: [
          'AI 컴패니언은 정보를 찾아 주는 AI 비서와 달리, 대화 상대가 되어 주는 AI입니다. 하루 이야기를 나누고, 고민을 들어 주고, 때로는 설레는 이야기의 주인공이 되게 해 주는 것이 목적이에요.',
          '사석의 컴패니언은 직업과 과거, 말투와 버릇이 있는 캐릭터입니다. 영화감독, 편집자, 반도체 엔지니어, 협상가, 기자처럼 각자 사는 세계가 달라서 대화의 결도 매번 다릅니다.',
        ],
      },
      {
        heading: '사석 컴패니언이 다른 점',
        paragraphs: ['같은 AI 대화라도 오래 이어 갈수록 차이가 드러나도록 만들었습니다.'],
        bullets: [
          '기억: 취향, 약속, 고민, 함께 쓴 이야기를 기억하고 다음 대화에서 먼저 꺼냅니다. 캐릭터가 기억한 내용은 설정에서 보고 고칠 수 있고, 한 캐릭터의 기억은 다른 캐릭터에게 전해지지 않아요.',
          '관계: 어색한 첫 만남에서 시작해 친구, 설렘, 로맨스로 천천히 가까워집니다. 무엇을 말하고 어떻게 대하느냐에 따라 캐릭터의 반응이 달라져요.',
          '채팅과 통화: 글로 이야기하다 목소리가 듣고 싶으면 전화로 바꾸고, 통화가 끝나면 그 이야기가 다시 채팅으로 이어집니다.',
          `사진: 대화 중에 캐릭터가 지금 있는 곳의 모습을 사진으로 보내 줘요(무료 월 ${loungePhotoMonthly.free}장, Plus 월 ${loungePhotoMonthly.pro}장).`,
          '나만의 캐릭터: 이름과 직업만 적어도 AI가 성격과 말투를 채워 주고, 직접 시나리오를 써서 오늘 밤의 무대를 정할 수 있어요(Plus).',
        ],
      },
      {
        heading: '안전하게 이용하세요',
        paragraphs: [
          seoVirtualNotice,
          '힘든 이야기를 꺼내면 캐릭터는 장난과 설렘을 내려놓고 먼저 들어 주며, 위험한 순간에는 도움받을 수 있는 곳을 안내합니다. 불편한 답변은 답변 아래 ‘신고’로 알려 주세요. 계정과 모든 기록은 설정에서 직접 삭제할 수 있습니다.',
        ],
      },
    ],
    faq: [
      { question: 'AI 컴패니언이 뭔가요?', answer: '대화 상대가 되어 주는 AI입니다. 정보를 찾아 주는 비서가 아니라, 나를 기억하고 이야기를 이어 가며 가까워지는 캐릭터와 대화하는 서비스예요. 사석은 한국어 AI 컴패니언 서비스입니다.' },
      { question: '사석은 무료로 쓸 수 있나요?', answer: `가입하면 무료로 시작할 수 있고, ${loungeFreePlan.features.join(', ')}가 제공됩니다. 음성 통화 월 ${callMinutes}분, 채팅 무제한, 장기 기억, 나만의 캐릭터 제작은 Plus 이용권(월 ${won(pro.price)})에서 쓸 수 있어요.` },
      { question: '캐릭터가 나를 정말 기억하나요?', answer: '네. 취향과 약속, 고민, 함께 쓴 이야기를 기억해 다음 대화에서 이어 갑니다. 기억한 내용은 직접 확인하고 고칠 수 있고, 건강이나 연락처 같은 민감한 이야기는 기억하지 않아요.' },
      { question: '실제 사람과 대화하는 건가요?', answer: '아니요. 캐릭터와 사진, 목소리는 모두 AI로 만든 가상의 인물이며 실제 사람이 아닙니다.' },
      { question: '몇 살부터 이용할 수 있나요?', answer: '사석은 만 18세 이상을 위한 서비스입니다.' },
    ],
    related: ['/ai-call', '/english-practice', '/voice-chat', '/character-chat'], showCast: true,
  },
  {
    slug: 'ai-call', path: '/ai-call', label: 'AI 전화·AI 통화',
    title: 'AI 전화 · AI 통화 — 전화 걸어 주는 캐릭터와 목소리 대화 | 사석에서',
    description: '정해 둔 시간에 캐릭터가 먼저 전화를 걸어 오고, 대화방에서는 내가 걸어 말로 대화해요. 예약 전화는 안드로이드 앱 베타.',
    h1: 'AI 전화·AI 통화: 전화 걸어 주는 캐릭터',
    lead: `${callPositioning.lead} ${callPositioning.scope}`,
    keywords: ['AI 전화', 'AI 통화', 'AI 전화 통화', '캐릭터에게 전화', '전화 걸어 주는 AI'],
    sections: [
      {
        heading: '캐릭터가 먼저 거는 예약 전화',
        paragraphs: [
          '1:1 대화방의 ‘대화 설정’ › ‘예약 전화’에서 시간(한국 시간)과 요일을 정해 두면, 그 시간에 캐릭터가 먼저 전화를 걸어요. 받으면 목소리로 대화가 이어지고, 받지 못하면 채팅에 부재중 한 줄이 남아요.',
          callPositioning.scope,
        ],
        bullets: [
          '벨은 45초 동안 울리고, 받기와 거절 화면이 떠요. 앱에서 알림을 켜 두어야 해요.',
          '영어 수업은 받으면 채팅과 수업 카드 화면으로 열리고, 음성은 그대로 연결돼요.',
          '예약 전화로 건 통화는 이번 달 통화 시간에 포함돼요.',
        ],
      },
      {
        heading: '내가 거는 AI 전화는 이렇게 진행돼요',
        paragraphs: ['글자를 입력할 필요가 없습니다. 전화를 걸고 말하면 말한 내용이 글로 바뀌어 캐릭터에게 전해지고, 캐릭터의 대답은 합성 목소리로 바로 들려요.'],
        bullets: [
          '채팅 화면에서 ‘음성(전화)모드’을 누르면 통화가 시작됩니다. 처음 한 번 마이크 사용을 허용해 주세요.',
          '통화 중에도 캐릭터는 지난 대화와 기억을 알고 있어서 “어제 말한 면접은 어땠어요?”처럼 이어서 이야기해요.',
          '통화를 끊으면 오간 이야기가 채팅 기록으로 남고, 그대로 글로 이어 갈 수 있습니다.',
          '안드로이드 앱에서는 화면이 꺼지거나 잠겨도 통화가 끊기지 않아요.',
        ],
      },
      {
        heading: '캐릭터마다 다른 목소리',
        paragraphs: [
          '낮고 단단한 중저음, 느긋하고 건조한 여유, 맑고 단정한 말투처럼 캐릭터마다 어울리는 목소리와 말투가 있습니다. 통화 전에 캐릭터 소개 화면에서 샘플 목소리를 들어 볼 수 있어요.',
          '나만의 캐릭터를 만들 때는 여섯 가지 목소리 중에서 어울리는 목소리를 골라 입힐 수 있습니다.',
        ],
      },
      {
        heading: '통화 시간과 요금',
        paragraphs: [
          `통화 시간은 통화한 시간을 초 단위로 세어 한 달 기준으로 계산합니다. Plus 이용권은 월 ${callMinutes}분이고, 이용권별 시간은 요금제 화면에서 확인할 수 있어요. 통화 시간을 다 써도 채팅은 계속 이어 갈 수 있습니다.`,
          '목소리 부담이 있거나 조용한 곳에서는 언제든 ‘채팅으로 대화’로 바꿀 수 있어요.',
        ],
      },
      {
        heading: '개인정보와 안전',
        paragraphs: [
          '말한 내용은 대화를 위해 글로 전사되며, 원본 음성은 저장하지 않습니다. 전화 속 캐릭터의 목소리는 AI가 만든 합성 음성이고 실제 사람이 아닙니다.',
        ],
      },
    ],
    faq: [
      { question: '캐릭터가 먼저 전화를 걸어 주나요?', answer: '네. 1:1 대화방의 ‘대화 설정’ › ‘예약 전화’에서 시간과 요일을 정해 두면 그 시간에 캐릭터가 전화를 걸어요. 다만 지금은 안드로이드 앱에서만 벨이 울리고 베타테스터에게 열려 있으며, 웹에서는 예약만 되고 벨은 울리지 않아요.' },
      { question: 'AI 전화는 어떻게 거나요?', answer: '사석에서 캐릭터를 골라 대화방에 들어간 뒤 ‘음성(전화)모드’ 버튼을 누르고 마이크를 허용하면 됩니다. 말하면 캐릭터가 실시간으로 대답해요.' },
      { question: 'AI 통화는 무료인가요?', answer: `통화 시간은 이용권에 따라 달라요. Plus 이용권(월 ${won(pro.price)})은 월 ${callMinutes}분 통화할 수 있고, 무료 이용 범위의 통화 시간은 베타 기간에 바뀔 수 있어 요금제 화면에서 확인해 주세요.` },
      { question: '통화 내용이 저장되나요?', answer: '말한 내용은 대화를 위해 글로 전사되어 대화 기록에 남지만, 원본 음성은 저장하지 않습니다. 기록과 계정은 설정에서 직접 삭제할 수 있어요.' },
      { question: '전화 상대는 실제 사람인가요?', answer: '아니요. 목소리까지 모두 AI가 합성한 가상의 인물입니다.' },
      { question: '통화 중에 앱을 닫아도 되나요?', answer: '안드로이드 앱에서는 화면이 꺼지거나 잠겨도 통화가 이어집니다. 웹에서는 통화 화면을 열어 둔 동안 통화가 유지돼요.' },
    ],
    related: ['/english-practice', '/voice-chat', '/ai-companion', '/character-chat'],
  },
  {
    slug: 'voice-chat', path: '/voice-chat', label: '음성 채팅·음성 컴패니언',
    title: '음성 채팅 AI · 음성 컴패니언 — 말로 나누는 대화 | 사석에서',
    description: '타이핑 대신 말로 이야기하는 음성 컴패니언. 채팅과 음성을 오가며 나를 기억하는 AI와 대화해 보세요.',
    h1: '음성 채팅 AI, 말로 나누는 음성 컴패니언',
    lead: '키보드를 두드리지 않고 말로 하는 대화. 사석의 음성 컴패니언은 채팅과 음성을 끊김 없이 오가며, 하루 이야기를 나만의 속도로 들어 줍니다.',
    keywords: ['음성 채팅', '음성 컴패니언', 'AI 음성 대화', '목소리로 대화'],
    sections: [
      {
        heading: '음성 컴패니언이란',
        paragraphs: [
          '음성 컴패니언은 글이 아니라 목소리로 대화하는 AI 대화 상대입니다. 퇴근길에 혼잣말처럼 하루를 풀어놓거나, 잠들기 전에 가볍게 수다를 떨고 싶을 때처럼 손이 자유롭지 않은 순간에 잘 어울려요.',
          '사석은 목소리가 중심에 있는 서비스입니다. 캐릭터마다 목소리와 말투, 말의 속도가 다르고, 같은 이야기도 어떤 목소리로 듣느냐에 따라 전혀 다른 분위기가 돼요.',
        ],
      },
      {
        heading: '음성 채팅과 글 채팅을 자유롭게',
        paragraphs: ['대화는 한 가지 방식에 묶이지 않습니다.'],
        bullets: [
          '글로 천천히 이야기하다가 ‘음성(전화)모드’로 바꾸면 곧바로 음성 대화가 됩니다.',
          '음성 대화 중에도 ‘채팅으로 대화’를 누르면 같은 대화가 글로 이어져요.',
          '음성으로 나눈 이야기는 대화 기록에 글로 남아 나중에 다시 볼 수 있습니다.',
          '대사뿐 아니라 *창밖을 보며 웃는다* 같은 행동까지 쓰는 롤플레이도 글 채팅에서 할 수 있어요.',
        ],
      },
      {
        heading: '이럴 때 써 보세요',
        paragraphs: [
          '말하다 보면 정리되는 고민, 소리 내어 연습하고 싶은 이야기, 누군가의 목소리가 그리운 밤. 음성 컴패니언은 그런 순간의 말 상대입니다. 다만 의학·법률·투자 상담이나 위기 상황의 전문적인 도움을 대신하지는 않아요. 힘들 때는 가까운 사람이나 전문 기관의 도움을 받으세요.',
        ],
      },
    ],
    faq: [
      { question: '음성 컴패니언은 어떻게 시작하나요?', answer: '사석에 가입하고 캐릭터를 고른 뒤 대화방에서 ‘음성(전화)모드’을 누르면 됩니다. 마이크 사용을 허용하면 말로 바로 대화할 수 있어요.' },
      { question: '음성 채팅과 글 채팅을 섞어 쓸 수 있나요?', answer: '네. 같은 대화 안에서 언제든 음성과 글을 오갈 수 있고, 음성으로 한 이야기도 대화 기록에 글로 남습니다.' },
      { question: '목소리는 실제 사람인가요?', answer: '캐릭터의 목소리는 AI가 합성한 음성입니다. 실제 성우나 사람의 통화가 아니에요.' },
      { question: '한국어로 대화할 수 있나요?', answer: '사석은 한국어 서비스이고, 캐릭터는 자연스러운 한국어 말투로 대화합니다.' },
      { question: '음성 대화에 요금이 드나요?', answer: `음성 통화는 Plus 이용권(월 ${won(pro.price)}, 월 ${callMinutes}분)에서 본격적으로 쓸 수 있고, 채팅은 가입하면 무료로 시작할 수 있어요.` },
    ],
    related: ['/ai-call', '/ai-companion', '/character-chat'],
  },
  {
    slug: 'character-chat', path: '/character-chat', label: 'AI 캐릭터 채팅',
    title: 'AI 캐릭터 채팅 — 롤플레이와 나만의 캐릭터 만들기 | 사석에서',
    description: '개성 있는 AI 캐릭터와 채팅하고 롤플레이를 즐겨 보세요. 캐릭터와 시나리오를 직접 만들 수도 있어요.',
    h1: 'AI 캐릭터 채팅: 이야기의 주인공이 되어 보세요',
    lead: `직업과 과거, 말투와 비밀을 가진 ${castCount}명의 AI 캐릭터와 채팅하고, 준비된 시나리오로 롤플레이를 시작하거나 캐릭터와 장면을 직접 만들어 보세요.`,
    keywords: ['AI 캐릭터 채팅', '캐릭터 챗', 'AI 롤플레이', '캐릭터 만들기'],
    sections: [
      {
        heading: '살아 있는 캐릭터',
        paragraphs: [
          '사석의 캐릭터는 한 줄 설정이 아니라 살아온 이야기와 일화, 직업의 전문 지식을 가진 인물입니다. 그래서 같은 질문에도 직업과 성격에 따라 대답이 다르고, 대화가 깊어질수록 새로운 면이 드러나요.',
          '캐릭터는 친한 정도에 따라 다르게 반응합니다. 내가 한 말과 행동이 쌓이면서 처음의 경계는 풀리고, 때로는 서운해하기도 해요.',
        ],
      },
      {
        heading: '롤플레이와 시나리오',
        paragraphs: ['대사와 행동을 함께 쓰는 롤플레이로 장면을 같이 만들어 갑니다.'],
        bullets: [
          '준비된 시나리오: 계약 연애, 미스터리, 여행, 썸과 서스펜스 같은 이야기를 골라 첫 장면부터 시작해요.',
          '배경 바꾸기: 카페, 루프탑, 바다 테라스처럼 대화의 분위기에 맞게 장면을 바꿀 수 있어요.',
          '답장 추천: 말문이 막히면 대화 흐름에 맞는 한 줄을 추천받을 수 있어요.',
        ],
      },
      {
        heading: '나만의 캐릭터 만들기',
        paragraphs: [
          '이름과 나이, 직업만 적어도 AI가 살아온 이야기와 성격, 말투를 채워 줍니다. 나를 소개하는 페르소나와 첫 장면을 적으면 캐릭터가 그것을 알고 다가와요. 목소리까지 골라 입힌 뒤 검수를 거쳐 공개하면 다른 사람도 내 캐릭터와 이야기할 수 있습니다. 나만의 캐릭터 제작은 Plus 이용권에서 제공돼요.',
        ],
      },
    ],
    faq: [
      { question: 'AI 캐릭터 채팅은 무료인가요?', answer: `가입하면 ${loungeFreePlan.features[0]}로 무료로 시작할 수 있어요. 채팅 무제한은 Plus 이용권(월 ${won(pro.price)})에서 제공됩니다.` },
      { question: '캐릭터를 직접 만들 수 있나요?', answer: '네. 이름, 나이, 직업만 적어도 AI가 성격과 말투를 채우고, 시나리오와 목소리까지 정할 수 있습니다(Plus). 검수를 거쳐 공개하면 다른 사람도 이용할 수 있어요.' },
      { question: '롤플레이도 되나요?', answer: '네. 대사와 *행동*을 함께 쓰는 롤플레이를 지원하고, 준비된 시나리오로 시작하거나 직접 첫 장면을 쓸 수 있어요.' },
      { question: '캐릭터와 계속 이야기하면 달라지나요?', answer: '네. 지난 대화를 기억하고, 함께한 시간과 대화에 따라 관계가 천천히 깊어지며 반응도 달라집니다.' },
      { question: '캐릭터는 실제 인물인가요?', answer: '아니요. 모든 캐릭터는 AI로 만든 가상의 인물이고, 사진도 AI가 만든 이미지입니다.' },
    ],
    related: ['/ai-companion', '/ai-call', '/voice-chat'], showCast: true,
  },
  {
    slug: 'english-practice', path: '/english-practice', label: '영어 다듬기·AI 영어 회화',
    title: 'AI 영어 회화 · 내 영어 다듬기 — 전화로 말하며 연습 | 사석에서',
    description: '내 영어를 원어민 표현으로 다듬고, 제대로 말할 때까지 함께하는 AI 영어 회화 튜터. 채팅과 전화로 연습해요.',
    h1: 'AI 영어 회화, 내 영어 다듬기: 전화로 말하며 연습해요',
    lead: '내 영어 다듬기는 사석의 AI 튜터와 영어로 직접 말하며 연습하는 수업이에요. 채팅으로도, 전화로도 할 수 있고, 정해 둔 시간에 튜터가 먼저 전화를 거는 예약 수업은 지금 안드로이드 앱 베타테스터에게 열려 있어요(웹에서는 예약만 되고 벨은 울리지 않아요).',
    keywords: ['AI 영어 회화', '영어 다듬기', 'AI 영어 튜터', '영어 말하기 연습', '비즈니스 영어'],
    sections: [
      {
        heading: '내 영어 다듬기는 이런 수업이에요',
        paragraphs: ['콩글리시로 어설프게 넘어가지 않아요. 내가 하고 싶은 말을 원어민 표현으로 다듬고, 제대로 말할 때까지 함께해요. 정답은 먼저 보여 주지 않고 내가 먼저 영어로 말해요.'],
        bullets: [
          '수업을 시작하면 ‘오늘 수업 목표’ 카드에서 목표 레벨(B1 초급 · B2 중급 · C1 상급), 학습 목적(업무·회의, 여행, 이직·면접 등), 대화하고 싶은 주제를 고르거나 직접 적어요.',
          '막히면 ‘힌트 받기’를 눌러요. 뜻 → 첫 단어 → 정답 순서로 한 단계씩만 열려요.',
          '내가 한 말 아래에 목표 레벨로 고친 문장과 더 세련된 표현, 고친 이유가 붙어요.',
          '힌트 없이 말하면 ‘스스로 말함’, 다른 날 또 말하면 ‘다른 날도 말함’, 대화에서 먼저 쓰면 ‘내 것’이 돼요. 잊을 즈음 다시 물어봐요.',
          '학습 보드에 넣은 단어와 표현이 날짜별, 순위와 레벨별로 정리돼요.',
        ],
      },
      {
        heading: '튜터는 두 명이에요',
        paragraphs: ['차유진은 성인 영어 튜터로, 일상에서 쓰는 자연스러운 표현으로 다듬어 줘요. 문정우는 국제회의 통역사로, 회의·협상·발표에 어울리는 격식 있는 표현으로 다듬고 한국 사람이 왜 그 표현을 헷갈리는지도 짚어 줘요. 두 사람 모두 AI로 만든 가상의 인물이에요.'],
      },
      {
        heading: '전화로 영어 말하기',
        paragraphs: [
          '내 영어 다듬기에서는 영어로 말해도, 한국어와 섞어 말해도 그대로 알아들어요. 통화 중에도 과제와 진도, 기록이 이어지고, 끊으면 내용이 채팅으로 돌아와요.',
          callPositioning.scope,
        ],
        bullets: [
          '내가 거는 전화: 채팅 화면의 ‘음성(전화)모드’ 버튼으로 시작해요.',
          '튜터가 거는 예약 전화: 1:1 대화방의 ‘대화 설정’ › ‘예약 전화’에서 시간과 요일을 정하면 그 시간에 튜터가 전화를 걸어요.',
        ],
      },
      {
        heading: '알아 두세요',
        paragraphs: ['공인 영어 시험이나 평가를 대신하지 않아요. 튜터는 AI로 만든 가상의 인물이에요.'],
      },
    ],
    faq: [
      { question: 'AI와 영어 회화를 연습할 수 있나요?', answer: '네. 사석의 내 영어 다듬기에서 AI 튜터와 영어로 말하며 연습해요. 내가 먼저 말하고, 어색한 표현은 목표 레벨(B1~C1)로 고쳐 줘요. 채팅과 전화 둘 다 쓸 수 있어요.' },
      { question: '전화로도 영어를 연습할 수 있나요?', answer: '네. 채팅 화면의 ‘음성(전화)모드’ 버튼을 누르면 통화로 바뀌고, 영어로 말해도 한국어와 섞어 말해도 알아들어요. 끊으면 내용이 채팅으로 돌아와요.' },
      { question: '튜터가 정해진 시간에 전화를 걸어 주나요?', answer: '예약 전화로 가능해요. 시간과 요일을 정해 두면 그 시간에 튜터가 걸어요. 다만 지금은 안드로이드 앱에서만 벨이 울리고 베타테스터에게 열려 있으며, 웹에서는 예약만 되고 벨은 울리지 않아요.' },
      { question: '레벨은 어떻게 정하나요?', answer: '수업을 시작할 때 목표 레벨(B1 초급, B2 중급, C1 상급)과 학습 목적, 주제를 고르거나 직접 적어요.' },
      { question: '무료로 쓸 수 있나요?', answer: `가입하면 무료로 시작할 수 있고(${loungeFreePlan.features.join(', ')}), 내 영어 다듬기와 실전 훈련 통화는 테스트 기간 동안 무료예요. 통화 시간은 요금제 화면에서 확인해 주세요.` },
      { question: '공인 영어 시험 점수를 올려 주나요?', answer: '아니요. 시험 대비나 공인 평가를 대신하지 않고, 실제로 말하는 연습을 돕는 서비스예요.' },
    ],
    related: ['/ai-call', '/writing-practice', '/negotiation-practice', '/interview-practice'],
  },
  {
    slug: 'writing-practice', path: '/writing-practice', label: '글쓰기 첨삭·글쓰기 연습',
    title: 'AI 글쓰기 첨삭 · 글쓰기 연습 — 편집자와 기자의 눈으로 | 사석에서',
    description: '감성 글쓰기와 논리·설득 글쓰기 과제를 골라 쓰면, AI 편집자·기자 캐릭터가 항목별로 첨삭해 줘요.',
    h1: 'AI 글쓰기 첨삭: 편집자와 기자 캐릭터와 연습해요',
    lead: '사석의 글쓰기 클래스는 과제를 골라 쓰면 AI 캐릭터가 항목별 점수와 고칠 곳을 짚어 주는 1:1 클래스예요. 감성적·문학적 글쓰기는 출판 편집자 윤서연, 논리적·설득적 글쓰기는 사회부 기자 윤지안과 해요. 두 사람 모두 AI로 만든 가상의 인물이에요.',
    keywords: ['AI 글쓰기 첨삭', '글쓰기 연습', 'AI 글쓰기 클래스', '글쓰기 피드백'],
    sections: [
      {
        heading: '두 가지 글쓰기 클래스',
        paragraphs: ['입력창 위 ‘글쓰기 과제’에서 하나를 골라 쓰면 시작해요.'],
        bullets: [
          '윤서연 · 감성적·문학적 글쓰기: 오감 묘사, 이름 없는 감정, 보내지 않을 편지, 사물 에세이, 첫 문장 다시 쓰기, 덜어 내기 중에서 골라요. 쓴 글에는 감각·절제·리듬·여운을 매긴 첨삭 카드와 다시 쓴 예가 붙어요.',
          '윤지안 · 논리적·설득적 글쓰기: 주장 한 문장, 근거 세 개, 반론 먼저, 칼럼 첫 문단, 사실과 의견 가르기, 제안 메일, 세 줄 요약 중에서 골라요. 기자의 눈으로 주장·근거·반론·구조를 매기고 고칠 곳을 짚어 줘요.',
        ],
      },
      {
        heading: '첨삭은 이렇게 붙어요',
        paragraphs: ['쓴 글 아래에 첨삭 카드가 붙고, 지난 첨삭은 ‘첨삭 기록’에 쌓여요.'],
        bullets: [
          '항목별 점수와 잘된 점',
          '고칠 곳: 원문 → 고친 문장과 그 이유',
          '다시 쓴 예와 다음에 해 볼 것',
        ],
      },
      {
        heading: '시작하는 법',
        paragraphs: ['홈에서 ‘글쓰기’ 분야 버튼을 누르고 윤서연이나 윤지안의 캐릭터 페이지에서 ‘클래스 시작하기’를 누르면 클래스 방이 열려요.'],
      },
      {
        heading: '사석은 어떤 서비스인가요',
        paragraphs: [callPositioning.lead, '글쓰기 클래스는 그중 글로 연습하는 쪽이에요.'],
      },
    ],
    faq: [
      { question: 'AI가 글을 첨삭해 주나요?', answer: '네. 과제를 골라 글을 쓰면 AI 캐릭터가 항목별 점수, 잘된 점, 고칠 곳(원문 → 고친 문장과 이유), 다시 쓴 예를 첨삭 카드로 보여 줘요.' },
      { question: '어떤 글을 연습할 수 있나요?', answer: '감성적·문학적 글쓰기(오감 묘사, 보내지 않을 편지 등)와 논리적·설득적 글쓰기(주장과 근거, 칼럼 첫 문단, 제안 메일 등)를 연습해요.' },
      { question: '첨삭해 주는 사람은 실제 편집자나 기자인가요?', answer: '아니요. 윤서연과 윤지안은 AI로 만든 가상의 인물이고, 실제 전문가의 조언이나 공인 평가를 대신하지 않아요.' },
      { question: '글쓰기 클래스는 어떻게 시작하나요?', answer: '홈에서 ‘글쓰기’ 분야 버튼을 누르고 캐릭터 페이지의 ‘클래스 시작하기’를 누른 뒤, 입력창 위 ‘글쓰기 과제’에서 과제를 골라요.' },
      { question: '무료로 쓸 수 있나요?', answer: `가입하면 무료로 시작할 수 있고(${loungeFreePlan.features.join(', ')}), 자세한 한도와 요금은 요금제 화면에서 확인해 주세요.` },
    ],
    related: ['/english-practice', '/negotiation-practice', '/interview-practice', '/ai-call'],
  },
  {
    slug: 'negotiation-practice', path: '/negotiation-practice', label: '협상 연습·AI 협상 시뮬레이션',
    title: 'AI 협상 연습 — 연봉·중고차·전세 협상을 상대와 직접 | 사석에서',
    description: '협상가 캐릭터가 상대편이 되어 버티고, 끝나면 내가 가져온 몫을 숫자로 보여 주는 AI 협상 연습이에요.',
    h1: 'AI 협상 연습: 상대가 되어 버티는 협상가와 실전처럼',
    lead: '사석의 협상 훈련은 AI 협상가 강무진이 상대편을 맡고, 연봉·중고차·전세·견적·단가·토지 매입 같은 상황으로 연습하는 1:1 실전 훈련이에요. 채팅으로도 전화로도 할 수 있고, 끝나면 내가 가져온 몫을 숫자로 보여 줘요.',
    keywords: ['AI 협상 연습', '협상 시뮬레이션', '연봉 협상 연습', '협상 훈련'],
    sections: [
      {
        heading: '협상 훈련은 이렇게 진행돼요',
        paragraphs: ['캐릭터 페이지의 ‘협상 훈련 시작하기’를 누르면 훈련 전용 방이 열려요.'],
        bullets: [
          '‘훈련 설정’에서 상황을 골라요: 중고차 사기, 프리랜서 견적, 연봉 협상, 전세 재계약, 거래처 단가 인상 막기, 마지막 필지 매입(고급).',
          '상대 난이도는 입문 · 실전 · 고수 중에서 골라요. 내 목표 금액, 마지노선, 협상이 깨지면 쓸 대안을 적어 두면 결과와 비교해 줘요.',
          '상대는 정해진 규칙대로만 양보해요. 근거 있는 숫자, “…해 주시면 …하겠습니다” 같은 맞바꾸기, 대안 제시에는 더 움직이고, 압박에 바로 물러서면 덜 움직여요. 질문을 잘하면 숨은 사정을 털어놔요.',
        ],
      },
      {
        heading: '결과는 규칙과 숫자로 보여 줘요',
        paragraphs: ['말로 구슬려도 상대의 한계선을 넘지 않아요. 합의하거나 판이 깨지면 강무진이 코치로 돌아와 상대의 실제 한계선과 숨은 사정을 공개하고, 상대가 양보할 수 있던 폭 중 몇 %를 가져왔는지, 잘한 수와 놓친 수를 알려 줘요.'],
      },
      {
        heading: '전화로도 연습해요',
        paragraphs: ['협상도 전화로 할 수 있어요. 채팅 화면의 ‘음성(전화)모드’ 버튼을 누르면 통화로 바뀌고, 타이핑 없이 바로 답해야 하는 긴장감까지 연습해요.', callPositioning.scope],
      },
      {
        heading: '알아 두세요',
        paragraphs: ['협상 결과와 점수는 연습을 돕기 위한 지표예요. 실제 협상 결과를 보장하지 않고, 강무진은 AI로 만든 가상의 인물이에요.'],
      },
    ],
    faq: [
      { question: 'AI로 협상 연습을 할 수 있나요?', answer: '네. 협상가 캐릭터 강무진이 상대편을 맡고, 연봉·중고차·전세·견적·단가·토지 매입 같은 상황으로 연습해요. 끝나면 내가 가져온 몫을 숫자로 보여 줘요.' },
      { question: '연봉 협상도 연습할 수 있나요?', answer: '네. 훈련 설정에서 연봉 협상 상황을 고를 수 있고, 내 목표 금액과 마지노선을 적어 두면 결과와 비교해 줘요.' },
      { question: '상대가 말로 구슬리면 넘어가나요?', answer: '아니요. 상대는 정해진 규칙대로만 양보하고, 말로 구슬려도 한계선을 넘지 않아요. 근거 있는 숫자와 맞바꾸기, 대안 제시에는 더 움직여요.' },
      { question: '전화로도 협상 연습을 할 수 있나요?', answer: '네. 채팅 화면의 ‘음성(전화)모드’ 버튼으로 통화로 바꿔 연습할 수 있어요.' },
      { question: '실제 협상 결과를 보장하나요?', answer: '아니요. 점수와 숫자는 연습을 돕는 지표이고, 실제 협상이나 계약 결과를 보장하지 않아요.' },
    ],
    related: ['/english-practice', '/interview-practice', '/writing-practice', '/ai-call'],
  },
  {
    slug: 'interview-practice', path: '/interview-practice', label: '면접 연습·AI 압박 면접',
    title: 'AI 모의 면접 · 압박 면접 연습 — 꼬리 질문까지 | 사석에서',
    description: '지원 직무에 맞춘 질문과 꼬리 질문으로 연습하는 AI 압박 면접. 끝나면 질문별 점수와 더 나은 답을 받아요.',
    h1: 'AI 압박 면접 연습: 두 번째 질문에서 무너지지 않게',
    lead: '사석의 면접 훈련은 AI 캐릭터 백도하가 면접관이 되어, 준비한 첫 답보다 꼬리 질문에 어떻게 답하는지를 연습하는 1:1 실전 훈련이에요. 채팅으로도 전화로도 할 수 있고, 끝나면 질문별 점수와 더 나은 답을 받아요.',
    keywords: ['AI 모의 면접', '압박 면접 연습', '면접 연습', '꼬리 질문'],
    sections: [
      {
        heading: '면접 훈련은 이렇게 진행돼요',
        paragraphs: ['캐릭터 페이지의 ‘면접 훈련 시작하기’를 누르면 훈련 전용 방이 열려요.'],
        bullets: [
          '‘훈련 설정’에 지원 직무와 경력을 적어요. 회사·업계, 채용 공고, 이력·자기소개 요약을 붙이면 그 내용으로 질문을 만들어요.',
          '압박 단계를 골라요: 부드럽게(답이 약할 때만 한 번), 보통(빈틈이 있으면 한 번), 압박(두 번까지, 좋은 답도 가끔 반박).',
          '답이 막연하거나 숫자·내 역할·결과가 빠지면 꼬리 질문이 와요. 압박은 답의 내용에만 해요. 사람을 깎아내리지 않아요.',
        ],
      },
      {
        heading: '끝나면 점수와 더 나은 답',
        paragraphs: ['면접이 끝나면 질문별 점수와 가장 약했던 답을 보여 주고, 내가 한 말로 더 나은 답을 다시 써 줘요. 내가 말하지 않은 숫자는 빈칸으로 남겨 채우게 해요.'],
      },
      {
        heading: '전화로도 연습해요',
        paragraphs: ['면접도 전화로 할 수 있어요. 채팅 화면의 ‘음성(전화)모드’ 버튼을 누르면 통화로 바뀌고, 이어폰을 끼면 전화 면접과 비슷한 느낌으로 연습할 수 있어요.', callPositioning.scope],
      },
      {
        heading: '알아 두세요',
        paragraphs: ['면접 점수는 연습을 돕기 위한 지표예요. 실제 채용 결과를 보장하지 않고, 백도하는 AI로 만든 가상의 인물이에요.'],
      },
    ],
    faq: [
      { question: 'AI로 모의 면접을 볼 수 있나요?', answer: '네. 면접관 캐릭터 백도하가 지원 직무와 이력에 맞춘 질문을 만들고, 답이 막연하면 꼬리 질문으로 파고들어요.' },
      { question: '압박 면접의 강도를 고를 수 있나요?', answer: '네. 부드럽게, 보통, 압박 중에서 고를 수 있어요. 압박은 답의 내용에만 하고 사람을 깎아내리지 않아요.' },
      { question: '면접이 끝나면 무엇을 받나요?', answer: '질문별 점수와 가장 약했던 답, 내가 한 말로 다시 쓴 더 나은 답을 받아요.' },
      { question: '전화로도 면접 연습을 할 수 있나요?', answer: '네. 채팅 화면의 ‘음성(전화)모드’ 버튼으로 통화로 바꿔 연습할 수 있어요.' },
      { question: '실제 채용 결과를 보장하나요?', answer: '아니요. 점수는 연습을 돕는 지표이고, 실제 채용 결과를 보장하거나 공인 평가를 대신하지 않아요.' },
    ],
    related: ['/english-practice', '/negotiation-practice', '/writing-practice', '/ai-call'],
  },
];

const guideOrder = ['/ai-call', '/english-practice', '/writing-practice', '/negotiation-practice', '/interview-practice', '/ai-companion', '/voice-chat', '/character-chat'];
/** The keyword and practice pages, the call first. Each has a route of its own in the app (SeoGuidePage). */
export const seoGuides: readonly SeoGuide[] = guideOrder.map(path => unorderedGuides.find(guide => guide.path === path)!);

const programLine = (program: typeof loungePrograms[number]) => `${program.field} — ${program.title}: ${program.text}`;

/**
 * The service introduction and the user guide (the app's /lounge/about and /lounge/guide): open to search under their own
 * titles, descriptions and addresses (2026-12-17; the server's page used to be the home's copy and the script then marked
 * them no-index). Their text is the visible page's: the lists come from loungeIntroContent.ts and loungeGuideContent.ts, which
 * the screens read as well. Not routed through SeoGuidePage: the lounge draws them.
 */
export const seoLoungePages: readonly SeoGuide[] = [
  {
    slug: 'about', path: '/lounge/about', label: '서비스 소개',
    title: '서비스 소개 — 전화 걸어 주는 AI 캐릭터와 실전 연습 | 사석에서',
    description: '정해 둔 시간에 캐릭터가 먼저 전화를 거는 AI 음성 서비스 사석 소개. 영어·글쓰기·협상·면접 연습 상대도 만나요.',
    h1: '사석 서비스 소개: 전화 걸어 주는 AI 캐릭터, 목소리로 말하고 부딪혀 보는 연습',
    lead: `${callPositioning.lead} ${callPositioning.scope} ${callPositioning.practice} 끝나면 무엇이 좋았고 무엇을 고칠지 기록으로 남아요.`,
    keywords: ['전화 걸어 주는 AI', '서비스 소개', '실전 연습'],
    sections: [
      {
        heading: '전화로 하는 연습',
        paragraphs: ['실전은 말로 하니까, 연습도 전화로 해요. 내 영어 다듬기도, 협상도, 면접도 전화로 할 수 있어요. 타이핑할 시간 없이 바로 답해야 하는 긴장감까지 그대로 연습해요. 통화가 끝나면 그 내용이 채팅과 기록으로 이어져요.'],
        bullets: [
          '정해 둔 시간에 캐릭터가 먼저 거는 예약 전화(지금은 안드로이드 앱 베타테스터에게 열려 있어요)',
          '대화방에서 내가 거는, 말하면 바로 대답하는 실시간 통화',
          '내 영어 다듬기는 영어로 말해도 그대로 알아들어요',
          '내 영어 다듬기와 실전 훈련 통화는 테스트 기간 동안 무료예요',
        ],
      },
      {
        heading: '배우고 싶은 것을, 그 분야의 사람과 직접',
        paragraphs: ['영어·협상·면접은 단계와 결과가 있는 1:1 실전 훈련으로, 글쓰기·문화기행·미술사는 과제와 명소, 작품을 골라 배우는 1:1 클래스로 해요.'],
        bullets: loungePrograms.map(programLine),
      },
      {
        heading: '말로 넘어가 주지 않는, 진짜 연습 상대',
        paragraphs: ['AI는 보통 사용자 편을 들어요. 그래서 사석의 훈련은 판정과 결과를 AI의 기분이 아니라 규칙과 점수로 정해요. 쉽게 져 주지 않는 상대라서, 연습한 만큼 실전에서 버틸 수 있어요.'],
        bullets: [...loungeFairness, ...loungeRecords].map(item => `${item.title}: ${item.text}`),
      },
      {
        heading: '마음 놓고 연습하도록',
        paragraphs: [seoVirtualNotice],
        bullets: loungeTrustItems.map(item => `${item.title}: ${item.text}`),
      },
      {
        heading: '세 걸음이면 첫 연습이에요',
        paragraphs: [],
        bullets: loungeStartSteps.map((item, index) => `${index + 1}) ${item.title}: ${item.text}`),
      },
    ],
    faq: [],
    related: ['/ai-call', '/english-practice', '/negotiation-practice', '/interview-practice'],
  },
  {
    slug: 'guide', path: '/lounge/guide', label: '이용 가이드',
    title: '이용 가이드 — 전화 걸어 주는 캐릭터와 연습 시작하는 법 | 사석에서',
    description: '예약 전화, 내가 거는 음성 통화, 영어 다듬기·협상·면접·글쓰기 시작하는 법을 카드로 정리한 사석 이용 가이드.',
    h1: '사석 이용 가이드: 전화 걸어 주는 캐릭터와 연습하는 법',
    lead: `${callPositioning.lead} ${callPositioning.scope} ${callPositioning.practice} 카드 여덟 장으로 쓰는 법을 정리했어요.`,
    keywords: ['이용 가이드', '예약 전화', '사용법'],
    sections: loungeGuideCards.map(card => ({ heading: card.title, paragraphs: [card.hook], bullets: [...card.points, `팁: ${card.tip}`] })),
    faq: [],
    related: ['/ai-call', '/english-practice', '/negotiation-practice', '/interview-practice'],
  },
];

export const seoGuideByPath = (path: string) => [...seoGuides, ...seoLoungePages].find(guide => guide.path === path);

export const seoHomeFaq: readonly SeoFaq[] = [
  { question: '사석은 어떤 서비스인가요?', answer: `${callPositioning.lead} ${callPositioning.scope} ${callPositioning.practice}` },
  { question: '캐릭터가 정말 먼저 전화를 걸어 주나요?', answer: '네. 1:1 대화방의 ‘대화 설정’ › ‘예약 전화’에서 시간과 요일을 정해 두면 그 시간에 캐릭터가 전화를 걸어요. 다만 지금은 안드로이드 앱에서만 벨이 울리고 베타테스터에게 열려 있으며, 웹에서는 예약만 되고 벨은 울리지 않아요.' },
  { question: 'AI 전화나 AI 통화도 할 수 있나요?', answer: `네. 대화방에서 ‘음성(전화)모드’을 누르면 캐릭터와 실시간으로 목소리 대화를 해요. 웹과 앱에서 쓸 수 있고, Plus 이용권은 월 ${callMinutes}분 통화할 수 있어요.` },
  { question: '영어, 글쓰기, 협상, 면접 연습도 할 수 있나요?', answer: '네. 홈의 분야 버튼에서 내 영어 다듬기, 글쓰기, 협상, 면접(그리고 미술과 여행)을 골라 그 분야의 캐릭터와 채팅이나 전화로 직접 말하며 연습해요. 끝나면 고친 문장이나 점수, 기록이 남아요.' },
  { question: '무료로 쓸 수 있나요?', answer: `가입하면 무료로 시작할 수 있고, ${loungeFreePlan.features.join(', ')}가 제공됩니다. Plus 이용권은 월 ${won(pro.price)}이에요.` },
  { question: '캐릭터는 실제 사람인가요?', answer: '아니요. 캐릭터와 사진, 목소리는 모두 AI로 만든 가상의 인물입니다. 사석은 만 18세 이상을 위한 서비스예요.' },
  { question: '어디서 이용하나요?', answer: '웹 브라우저에서 saseok.kr로 접속해 이용합니다. PC와 모바일 모두 쓸 수 있어요. 예약 전화의 벨은 안드로이드 앱에서만 울려요.' },
];

export const seoHome = {
  path: '/',
  title: callPositioning.homeTitle,
  description: callPositioning.metaDescription,
  h1: '실전 체험하기',
  lead: `${callPositioning.lead} ${callPositioning.scope}`,
  sections: [
    { heading: '전화로 만나는 캐릭터', paragraphs: [callPositioning.practice], bullets: [
      '예약 전화: 1:1 대화방에서 시간(한국 시간)과 요일을 정해 두면 그 시간에 캐릭터가 전화를 걸어요. 받으면 목소리로 대화하고, 못 받으면 채팅에 부재중 한 줄이 남아요(지금은 안드로이드 앱 베타테스터에게 열려 있어요)',
      '내가 거는 전화: 대화방의 ‘음성(전화)모드’ 버튼 하나로 캐릭터와 목소리로 대화하고, 끊으면 채팅으로 이어져요(웹과 앱)',
      '캐릭터마다 다른 목소리: 합성 목소리이고, 캐릭터 소개 화면에서 샘플을 들어 볼 수 있어요',
    ] },
    { heading: '실전 연습: 영어 · 글쓰기 · 협상 · 면접', paragraphs: ['홈의 분야 버튼에서 연습할 분야를 고르면 그 분야의 캐릭터가 연습 상대가 돼요. 내가 먼저 말하고, 끝나면 고친 문장이나 점수와 기록이 남아요.'], bullets: [
      '내 영어 다듬기: 내 문장을 목표 레벨(B1~C1)로 고쳐 주는 영어 회화 수업. 차유진(일상 영어), 문정우(비즈니스 영어)',
      '글쓰기: 감성적·문학적 글쓰기(윤서연)와 논리적·설득적 글쓰기(윤지안)를 항목별로 첨삭해요',
      '협상: 협상가 강무진이 상대편이 되어 버티고, 끝나면 내가 가져온 몫을 숫자로 보여 줘요',
      '면접: 백도하가 꼬리 질문으로 파고드는 압박 면접. 끝나면 질문별 점수와 더 나은 답을 받아요',
      '미술·여행: 근현대 미술사 클래스(선우령), 이탈리아·국립공원·일본 소도시 여행 대화(한지오·민서하·아사쿠라 미오)',
    ] },
    { heading: '나를 기억하는 캐릭터와, 연습이 끝난 저녁의 이야기', paragraphs: ['같은 캐릭터들과 이야기를 함께 만들어 가는 대화도 있어요. 훈련과는 따로 진행돼요.'], bullets: [
      'AI 컴패니언: 취향과 약속, 함께 쓴 이야기를 기억하고 천천히 가까워지는 캐릭터',
      '캐릭터 채팅·롤플레이: 대사와 행동을 함께 쓰는 롤플레이, 준비된 시나리오와 배경',
      '나만의 캐릭터: 이름과 직업만 적어도 AI가 성격과 말투를 채우는 캐릭터와 시나리오 만들기(Plus)',
    ] },
    { heading: '이용 방법과 요금', paragraphs: [
      `1) 가입하고 연습할 분야나 마음이 가는 캐릭터를 고릅니다. 2) 목표와 상황을 정하거나 준비된 이야기로 시작합니다. 3) 채팅으로, 또는 전화로 목소리를 들으며 대화합니다.`,
      `무료로 시작할 수 있고(${loungeFreePlan.features.join(', ')}), Plus 이용권은 월 ${won(pro.price)}입니다. Plus는 음성 통화 월 ${callMinutes}분, 채팅 무제한, 장기 기억, 나만의 캐릭터 제작을 포함해요.`,
    ] },
    { heading: '안심하고 이용하세요', paragraphs: [seoVirtualNotice] },
  ] as readonly SeoSection[],
};

const portraitOf = (character: LoungeCharacter) => (loungeHosts as readonly { id: string; portrait: string; voiceLabel: string }[]).find(host => host.id === character.id);
export const seoCharacterPortrait = (character: LoungeCharacter) => portraitOf(character)?.portrait ?? character.fullBody ?? '/brand/saseok-banner.jpg';
export const seoCharacterVoice = (character: LoungeCharacter) => portraitOf(character)?.voiceLabel ?? '';

const firstSentences = (text: string, max: number) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('다.'), cut.lastIndexOf('요.'));
  return end > max * 0.4 ? cut.slice(0, end + (cut[end] === '.' ? 1 : 2)) : `${cut.trimEnd()}…`;
};

/** What each practice character trains, for the title of the page ("차유진 — ... AI와 영어 회화 연습"). */
const practiceTopics: Readonly<Record<string, string>> = {
  teacher: '영어 회화', interpreter: '비즈니스 영어', closer: '협상', trickster: '압박 면접', ina: '감성 글쓰기', diplomat: '논리·설득 글쓰기',
  guide: '이탈리아 문화기행', explorer: '국립공원 탐험', mio: '일본 소도시 기행', velvet: '근현대 미술사',
};
/** The practice characters that have a training room with a phone call (the guide's call card: English, negotiation, interview). */
const practiceByPhone = new Set(['teacher', 'interpreter', 'closer', 'trickster']);

/** The phrases docs/seo-geo.md keeps out of text written for search: adult-mode and flirting wording. */
const searchTextBanned = /로맨스|플러팅|유혹|관능|성인 유저|성인 사석|카사노바/;
/** A character's job description without the sentences that carry such wording. */
const searchSafeRole = (character: LoungeCharacter) => {
  const kept = character.role.split(/(?<=\.)\s+/).filter(sentence => !searchTextBanned.test(sentence));
  return kept.length ? kept.join(' ') : character.job;
};

/** The sentences a character page and its static copy say about one character. */
export function seoCharacterPage(character: LoungeCharacter) {
  const voice = seoCharacterVoice(character);
  const program = loungePrograms.find(item => item.id === character.id);
  const supportChat = character.id === loungeDogyeomId;
  const role = searchSafeRole(character);
  const traits = character.personality.filter(item => !searchTextBanned.test(`${item.label} ${item.text}`)).slice(0, 4).map(item => `${item.label}: ${firstSentences(item.text, 90)}`);
  const callLine = `대화방의 ‘음성(전화)모드’ 버튼으로 ${character.name}${voice ? `의 목소리(${voice})` : ''}와 실시간 목소리 대화를 할 수 있어요. 통화 시간은 이용권에 따라 달라요(Plus 월 ${callMinutes}분).`;
  if (program) {
    const topic = practiceTopics[program.id] ?? program.title;
    return {
      path: `/lounge/characters/${character.id}`,
      title: `${character.name} — ${character.job} AI와 ${topic} 연습 · 사석에서`,
      description: `${character.name}(${character.job}) — ${program.title}. ${program.text.split(/(?<=\.)\s+/)[0]} AI로 만든 가상의 인물이에요.`,
      h1: `${character.name} — ${character.job}`,
      lead: program.text,
      quote: '',
      about: character.story[0] ? firstSentences(character.story[0], 260) : role,
      role,
      traits: [`연습 분야: ${program.field}`, `진행 방식: ${loungeProgramKind(program.id)}`, ...(practiceByPhone.has(program.id) ? ['채팅으로도, 전화로도 할 수 있어요'] : [])],
      voice,
      callLine,
    };
  }
  return {
    path: `/lounge/characters/${character.id}`,
    title: supportChat ? '한도겸 — 성인을 위한 AI 정신분석 대화 · 사석에서' : `${character.name} — ${character.job} AI 캐릭터와 목소리로 대화 · 사석에서`,
    description: supportChat
      ? '정신분석 AI 한도겸. 20~30대를 포함한 성인이 욕망과 무의식, 꿈, 반복되는 관계를 일대일 채팅과 음성으로 탐색해요.'
      : `${character.name}(${character.job}). ${firstSentences(role, 70).replace(/[.…]+$/, '')}. AI로 만든 가상의 인물과 목소리로 직접 이야기해 보세요.`,
    h1: `${character.name} — ${character.job}`,
    lead: supportChat ? `${character.tagline} ${loungeDogyeomNotice}` : character.tagline,
    quote: character.quote,
    about: character.story[0] ? firstSentences(character.story[0], 260) : role,
    role,
    traits,
    voice,
    callLine,
  };
}
