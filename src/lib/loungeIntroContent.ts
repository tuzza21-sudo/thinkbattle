/**
 * What the service introduction (/lounge/about, LoungeIntroduction.tsx) lists, as plain text: the page adds the pictures and
 * icons, and the static page written for search at build time (seoContent.ts) reads the same lists, so a crawler reads what
 * a visitor reads.
 *
 * What can be practised, and with whom (2026-11-26, by the owner: 사석 told apart from companion chat services, as
 * companions for hands-on practice of practical things). `training` ones have their own lesson or training room with
 * steps and results set by code; the others are taught in the character's one-to-one conversation.
 */
export const loungePrograms = [
  { id: 'teacher', field: '영어 회화 · B1~C1', title: '내 생각과 감정을 영어로', training: true,
    text: '일상의 장면을 주면 내가 먼저 영어로 말해요. 정답은 먼저 보여 주지 않고, 막히면 뜻 → 첫 단어 → 정답 순서로 힌트를 줘요. 내 문장은 목표 레벨로 고쳐 줘요.' },
  { id: 'interpreter', field: '비즈니스 영어 · 국제회의 동시통역사', title: '회의·협상·발표의 영어', training: true,
    text: '격식 있는 자리의 상황과 예문으로 연습해요. 같은 말이 상대에 따라 어떻게 다르게 들리는지, 한국 사람이 왜 그 표현을 헷갈리는지까지 짚어 줘요.' },
  { id: 'closer', field: '실전 협상 · 협상가', title: '상대가 되어 버티는 협상', training: true,
    text: '중고차, 연봉, 전세, 견적, 단가, 토지 매입. 협상가가 상대편을 맡고, 상대의 한계선과 숨은 사정은 끝날 때까지 숨겨져요. 끝나면 내가 가져온 몫을 숫자로 보여 줘요.' },
  { id: 'trickster', field: '압박 면접 · 심리 칼럼니스트', title: '두 번째 질문에서 무너지지 않게', training: true,
    text: '지원 직무와 이력에 맞춘 질문을 만들고, 답이 막연하면 꼬리 질문으로 파고들어요. 압박은 답에만 해요. 끝나면 질문별 점수와 더 나은 답을 받아요.' },
  { id: 'ina', field: '감성적·문학적 글쓰기 · 출판 편집자', title: '감정을 보여 주는 문장', training: true,
    text: '오감 묘사, 이름 없는 감정, 보내지 않을 편지, 덜어 내기 같은 과제를 골라 써요. 쓴 글에는 감각·절제·리듬·여운을 매긴 첨삭 카드와 다시 쓴 예가 붙어요.' },
  { id: 'diplomat', field: '논리적·설득적 글쓰기 · 사회부 기자', title: '주장과 근거로 움직이는 글', training: true,
    text: '주장 한 문장, 근거 세 개, 반론 먼저, 칼럼 첫 문단, 제안 메일 같은 과제를 골라 써요. 기자의 눈으로 주장·근거·반론·구조를 매기고 고칠 곳을 짚어 줘요.' },
  { id: 'guide', field: '이탈리아 문화기행 · 현지 가이드', title: '피렌체·베네치아 명소 탐험', training: true,
    text: '두오모, 우피치, 산 마르코, 리알토까지 15곳. 명소를 고르면 사진과 함께 배경과 역사, 문화유산의 가치, 꼭 볼 것을 보고, 한지오가 그곳에 함께 선 것처럼 안내해요.' },
  { id: 'explorer', field: '세계 국립공원 탐험 · 탐험 다큐멘터리스트', title: '로키에서 안데스, 캄차카까지', training: true,
    text: '옐로스톤, 그랜드캐니언, 밴프, 마추픽추, 플리트비체, 바이칼까지 25곳. 공원을 고르면 사진과 함께 지질과 역사, 꼭 볼 곳과 안전 수칙을 보고, 민서하가 그곳에 먼저 도착해 길과 풍경을 풀어 줘요.' },
  { id: 'mio', field: '일본 소도시 기행 · 로컬 문화 기록가', title: '안내책자에서 빠진 일본', training: true,
    text: '이네의 후나야, 시라카와고, 닛코, 고야산, 미야지마, 야쿠시마까지 세계유산 9곳을 포함한 26곳. 마을을 고르면 미오가 함께 내려서 골목과 식당, 그곳 사람들 이야기를 들려줘요. 여행하는 동안 대화와 관계는 이어지고, 미오의 원고와 고향 이야기도 나와요.' },
  { id: 'velvet', field: '근현대 미술사 · 미술사 전공 아트 디렉터', title: '그림 한 점에 담긴 시대', training: true,
    text: '모네, 고흐, 클림트, 칸딘스키부터 피카소, 워홀, 김환기까지. 작품을 고르면 선우령이 먼저 무엇이 보이는지 묻고, 시대와 보는 법, 의미를 풀어 줘요.' },
] as const;
export const loungeRecords = [
  { title: '학습 보드', text: '넣은 단어와 표현을 날짜별로, 순위와 레벨(B1 쉬움 · B2 보통 · C1 어려움)별로 정리해요. 무엇부터 할지 한눈에 보여요.' },
  { title: '결과 리포트', text: '협상은 상대의 실제 한계선과 내가 가져온 몫을, 면접은 질문별 점수와 가장 약했던 답을 보여 줘요.' },
  { title: '피드백 기록', text: '내가 한 말을 고친 문장이 날짜별로 쌓여요. 방을 새로 열어도 기록은 내 계정에 남아요.' },
];
export const loungeFairness = [
  { title: '정답을 먼저 보여 주지 않아요', text: '영어 표현은 내가 스스로 떠올려 말할 때까지 숨겨요. 힌트를 받고 말하면 "힌트로 말함", 혼자 말하면 "스스로 말함", 다른 날 또 말하면 "내 것"에 가까워져요.' },
  { title: '결과는 규칙이 정해요', text: '협상 상대는 정해진 규칙대로만 양보하고, 말로 구슬려도 한계선을 넘지 않아요. 면접 꼬리 질문도 고른 압박 단계에 따라 정해져요.' },
  { title: '끝나면 코치로 돌아와요', text: '협상가와 면접관은 훈련이 끝나면 역할을 내려놓고 코치가 되어 잘한 수와 놓친 수, 다음에 쓸 팁을 짚어 줘요.' },
  { title: '내 목표에 맞춰요', text: '내 영어 다듬기는 시작할 때 목표 레벨, 학습 목적, 대화하고 싶은 주제를 고르면 그에 맞는 상황으로 수업을 이끌어요.' },
];
export const loungeTrustItems = [
  { title: '가상의 인물이에요', text: '모든 캐릭터와 사진, 목소리는 AI로 만든 가상의 인물이에요. 실제 전문가의 조언이나 공인 시험·평가를 대신하지 않아요.' },
  { title: '훈련은 훈련답게', text: '내 영어 다듬기와 실전 훈련에서는 연애나 플러팅을 하지 않아요. 압박 면접도 답의 내용만 파고들고 사람을 깎아내리지 않아요.' },
  { title: '내 기록은 내 계정에', text: '학습 어휘와 피드백, 훈련 결과는 내 계정에만 보관되고, 계정을 삭제하면 모두 지워져요.' },
  { title: '숫자는 연습용이에요', text: '협상 결과와 면접 점수는 연습을 돕기 위한 지표예요. 실제 협상이나 채용 결과를 보장하지 않아요.' },
];
export const loungeStartSteps = [
  { title: '실전 훈련을 골라요', text: '홈의 분야 버튼(내 영어 다듬기·협상·면접·글쓰기·여행·미술)에서 오늘 연습할 분야를 골라요.' },
  { title: '목표와 상황을 정해요', text: '영어는 목표 레벨과 주제를, 협상은 상황과 난이도를, 면접은 직무와 압박 단계를 골라요.' },
  { title: '직접 말하고 고쳐요', text: '채팅으로, 또는 전화로 직접 말해요. 끝나면 피드백과 결과가 기록으로 남아요.' },
];

/** What kind of practice a program is: the label on its card. */
export const loungeProgramKind = (id: string) => ['guide', 'explorer', 'mio'].includes(id) ? '함께 여행' : ['ina', 'diplomat', 'velvet'].includes(id) ? '1:1 클래스' : '1:1 실전 훈련';
