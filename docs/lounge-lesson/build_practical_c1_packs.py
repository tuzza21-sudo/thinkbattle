# -*- coding: utf-8 -*-
"""Build practical C1 media vocab packs xlsx for lounge English lesson import."""
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, Border, Side, PatternFill, NamedStyle
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.table import Table, TableStyleInfo

OUT = Path(__file__).with_name("practical-c1-media-vocab-packs.xlsx")

# (pack_id, pack_name_ko, level, expression, meaning_ko, situation_ko, source_note)
# Curated chunks for practical C1: movies/drama/news/newspapers. Not copied wholesale from one published list.

ROWS: list[tuple[str, str, str, str, str, str, str]] = []


def add(pack_id: str, pack_name: str, level: str, items: list[tuple[str, str, str]], source: str):
    for expr, meaning, situation in items:
        ROWS.append((pack_id, pack_name, level, expr, meaning, situation, source))


# ── 1 Movie talk – discourse / reactions (40) ─────────────────────────────────
add("movie-discourse", "1. Movie talk – 담화·반응", "B2", [
    ("I mean", "그러니까 / 내 말은", "설명을 다시 고치며 말할 때",),
    ("you know", "있잖아 / 그거 알잖아", "상대와 공감대를 확인하며 이을 때",),
    ("come on", "에이 / 제발 / 설마", "재촉하거나 믿기 어려울 때",),
    ("come on now", "자 이제 / 그러지 마", "상대를 진정시키거나 설득할 때",),
    ("you're kidding", "농담이지?", "믿기 힘든 말을 들었을 때",),
    ("are you serious?", "진심이야?", "황당하거나 놀랄 때",),
    ("no way", "말도 안 돼 / 절대 안 돼", "강한 부정·놀라움",),
    ("for real?", "진짜야?", "사실 여부를 확인할 때",),
    ("fair enough", "그것도 일리 있네", "상대 말에 일단 수긍할 때",),
    ("that makes sense", "그거 말이 되네", "설명이 이해될 때",),
    ("I get it", "알겠어 / 이해했어", "상대 입장을 받아들였을 때",),
    ("I see what you mean", "무슨 말인지 알겠어", "뉘앙스까지 이해했다고 할 때",),
    ("what I'm saying is", "내가 말하려는 건", "핵심을 다시 짚을 때",),
    ("the thing is", "문제는 / 사실인즉", "핵심 난점을 꺼낼 때",),
    ("here's the thing", "자, 문제는 이거야", "중요한 사실을 꺼낼 때",),
    ("look", "있잖아 / 들어 봐", "주의를 끌며 시작할 때",),
    ("listen", "잠깐, 들어 봐", "진지하게 말할 때",),
    ("well", "글쎄 / 음", "답을 고르며 말을 열 때",),
    ("anyway", "아무튼 / 그건 그렇고", "화제를 돌리거나 정리할 때",),
    ("anyway,", "아무튼,", "장면 전환·화제 전환",),
    ("by the way", "그건 그렇고 / 그런데", "덧붙일 때",),
    ("speaking of which", "그 얘기가 나와서 말인데", "연관 화제로 넘어갈 때",),
    ("that said", "그렇긴 한데", "앞 말을 인정한 뒤 반전",),
    ("on the other hand", "다른 한편으로는", "대조할 때",),
    ("at the end of the day", "결국 / 따지고 보면", "결론을 내릴 때",),
    ("to be honest", "솔직히 말하면", "본심을 꺼낼 때",),
    ("honestly", "솔직히", "감정을 강조할 때",),
    ("basically", "기본적으로 / 한마디로", "요약을 시작할 때",),
    ("literally", "말 그대로 / (강조) 진짜", "과장·강조 (구어)",),
    ("apparently", "아무래도 / 듣자 하니", "전해 들은 사실",),
    ("supposedly", "supposedly / 그렇다고들 하는데", "확실치 않은 소문·주장",),
    ("as if", "마치 ~인 것처럼 / 어림없지", "비유 또는 비꼼",),
    ("whatever", "뭐 어때 / 알아서 해", "포기·짜증 (톤 주의)",),
    ("fine", "알겠어 / 됐어", "마지못해 동의",),
    ("okay then", "그럼 됐어", "대화를 닫을 때",),
    ("all right", "좋아 / 알겠어", "수긍·시작",),
    ("right", "그렇지 / 맞아", "맞장구",),
    ("exactly", "바로 그거야", "완전 동의",),
    ("totally", "완전 / 진짜", "강한 동의 (구어)",),
    ("same here", "나도 그래", "같은 경험·의견",),
], "구어 담화표지 (영화·드라마 고빈도)")

# ── 2 Movie talk – emotion / relationships (45) ───────────────────────────────
add("movie-emotion", "2. Movie talk – 감정·관계", "B2", [
    ("I'm done", "나 이제 끝이야 / 지쳤어", "관계·상황에서 손을 뗄 때",),
    ("I'm over it", "이제 그거 신경 안 써", "과거 일을 털어낼 때",),
    ("get over it", "그만 잊어 / 이겨 내", "상대에게 털고 가라고 할 때",),
    ("let it go", "그만둬 / 놓아줘", "집착을 말릴 때",),
    ("cut it out", "그만해", "장난·괴롭힘을 멈출 때",),
    ("knock it off", "그만둬", "짜증 나게 하는 행동을 막을 때",),
    ("give me a break", "좀 봐줘 / 말도 안 돼", "억울하거나 지칠 때",),
    ("leave me alone", "나 좀 내버려 둬", "공간을 원할 때",),
    ("back off", "물러나 / 관여 마", "경계를 그을 때",),
    ("stay out of this", "이건 끼어들지 마", "싸움에 끼지 말라고 할 때",),
    ("it's not about you", "네 얘기가 아니야", "자기중심적 반응을 끊을 때",),
    ("don't take it personally", "개인적으로 받아들이지 마", "비판을 부드럽게 할 때",),
    ("I didn't mean it like that", "그런 뜻으로 한 말이 아니야", "오해를 풀 때",),
    ("that came out wrong", "말이 잘못 나갔어", "실언을 인정할 때",),
    ("I owe you an apology", "사과할게", "진지하게 빌 때",),
    ("my bad", "내 실수", "가벼운 잘못 인정 (구어)",),
    ("I messed up", "내가 망쳤어", "실수를 인정할 때",),
    ("we need to talk", "우리 얘기 좀 해야겠어", "진지한 대화 예고",),
    ("hear me out", "내 말 끝까지 들어 봐", "설득 전에 청취를 부탁",),
    ("trust me", "나 믿어", "확신을 요구할 때",),
    ("I've got your back", "내가 네 편이야", "지지·보호를 약속할 때",),
    ("count on me", "나한테 기대도 돼", "도움을 약속할 때",),
    ("don't let me down", "실망시키지 마", "기대를 걸 때",),
    ("you let me down", "네가 날 실망시켰어", "배신·기대 실패",),
    ("I thought we were past this", "이 문제는 지난 줄 알았는데", "반복된 갈등에",),
    ("this isn't working", "이건 안 통해 / 안 돼", "관계·계획을 부정할 때",),
    ("we're not on the same page", "우린 생각이 안 맞아", "의견 불일치",),
    ("make up your mind", "결정해", "결정을 재촉할 때",),
    ("it's complicated", "복잡해서…", "이유를 다 말하기 어려울 때",),
    ("I need some space", "나 좀 혼자 있고 싶어", "거리 두기",),
    ("out of line", "선을 넘었어", "말·행동이 지나칠 때",),
    ("cross the line", "선을 넘다", "용납 범위를 넘을 때",),
    ("that's low", "치사하다 / 너무하다", "비열한 행동에",),
    ("how could you?", "어떻게 그럴 수 있어?", "배신감",),
    ("I can't deal with this", "나 이거 감당 못 하겠어", "감정적 한계",),
    ("I'm so done with this", "이젠 정말 지긋지긋해", "반복 스트레스",),
    ("get a grip", "정신 차려", "상대를 진정시킬 때 (거칠 수 있음)",),
    ("pull yourself together", "정신 차려 / 추스려", "감정 수습을 권할 때",),
    ("take a deep breath", "숨 한 번 쉬어", "진정 유도",),
    ("calm down", "진정해", "흥분을 낮출 때",),
    ("it's okay to be upset", "화나도 괜찮아", "감정을 인정해 줄 때",),
    ("I feel the same way", "나도 같은 기분이야", "공감",),
    ("that hurts", "그건 상처야", "말의 상처를 지적",),
    ("you always do this", "넌 맨날 이래", "패턴 비난 (갈등)",),
    ("not this again", "또 이 소리야?", "반복 논쟁에 질릴 때",),
], "드라마·영화 관계 갈등 숙어")

# ── 3 Phrasal – daily / spoken (50) ───────────────────────────────────────────
add("phrasal-daily", "3. Phrasal – 일상·구어", "B2", [
    ("figure out", "~을 알아내다 / 이해하다", "문제·의미를 파악할 때",),
    ("find out", "알게 되다 / 알아내다", "사실을 발견할 때",),
    ("end up", "결국 ~하게 되다", "예상과 다른 결과",),
    ("turn out", "알고 보니 ~이다", "결과가 밝혀질 때",),
    ("work out", "잘 풀리다 / 운동하다", "계획·관계·운동 맥락",),
    ("make up", "화해하다 / 지어내다", "화해 또는 거짓말",),
    ("make up for", "만회하다", "실수를 보상할 때",),
    ("catch up", "따라잡다 / 근황 나누다", "진도·만남",),
    ("keep up", "따라가다 / 유지하다", "속도·수준 유지",),
    ("give up", "포기하다", "시도를 멈출 때",),
    ("give in", "굴복하다 / 들어주다", "버티다 지칠 때",),
    ("back out", "발을 빼다", "약속·계약을 취소할 때",),
    ("back up", "뒷받침하다 / 후진하다", "주장 지원·운전",),
    ("blow off", "바람 맞히다 / 무시하다", "약속을 파토낼 때 (구어)",),
    ("call out", "공개적으로 지적하다", "잘못을 짚을 때",),
    ("call off", "취소하다", "행사·계획을 무를 때",),
    ("put off", "미루다", "일을 연기할 때",),
    ("put up with", "참다 / 견디다", "불쾌한 것을 견딜 때",),
    ("come up with", "(아이디어를) 내다", "해결책을 떠올릴 때",),
    ("come across", "우연히 마주치다 / ~처럼 보이다", "인상·발견",),
    ("come down to", "결국 ~의 문제다", "핵심을 좁힐 때",),
    ("get away with", "처벌 없이 넘어가다", "잘못이 안 들킬 때",),
    ("get along with", "잘 지내다", "사람 관계",),
    ("get into", "관심 갖기 시작하다 / 휘말리다", "취미·문제",),
    ("get out of", "빠져나오다 / 빼다", "의무·상황에서 벗어날 때",),
    ("go through", "겪다 / 살펴보다", "힘든 일·서류",),
    ("go over", "검토하다", "계획·대본을 다시 볼 때",),
    ("look into", "조사하다", "원인을 알아볼 때",),
    ("look after", "돌보다", "사람·일을 챙길 때",),
    ("look up to", "존경하다", "롤모델을 말할 때",),
    ("look down on", "무시하다 / 깔보다", "오만한 태도",),
    ("run into", "우연히 만나다 / 부딪히다", "사람·문제",),
    ("run out of", "~이 떨어지다", "시간·재고 부족",),
    ("run through", "빠르게 훑다 / 연습하다", "리허설·요약",),
    ("show up", "나타나다", "약속 장소에 올 때",),
    ("show off", "과시하다", "자랑할 때 (부정 뉘앙스)",),
    ("take on", "맡다 / 덤비다", "일·도전을 받아들일 때",),
    ("take over", "인수하다 / 대신하다", "역할·회사를 이어받을 때",),
    ("take off", "이륙하다 / 성공하기 시작하다 / 벗다", "맥락별 다의",),
    ("bring up", "화제로 올리다 / 키우다", "민감한 주제를 꺼낼 때",),
    ("bring about", "~을 초래하다", "변화를 일으킬 때 (다소 격식)",),
    ("break down", "고장 나다 / 무너지다 / 분해하다", "기계·감정·분석",),
    ("break up", "헤어지다", "연애 종료",),
    ("break into", "침입하다 / 갑자기 시작하다", "범죄·웃음 등",),
    ("hold on", "잠깐만 / 기다려", "통화·대화에서",),
    ("hold back", "참다 / 숨기다", "감정·정보를 억제",),
    ("point out", "지적하다", "사실을 짚어 줄 때",),
    ("sort out", "정리하다 / 해결하다", "혼란을 수습할 때",),
    ("stick to", "~을 고수하다", "계획·원칙을 지킬 때",),
    ("turn down", "거절하다 / 줄이다", "제안·음량",),
], "고빈도 구동사 (구어·미디어)")

# ── 4 News – reporting skeleton (50) ──────────────────────────────────────────
add("news-report", "4. News – 보도 골격", "C1", [
    ("according to", "~에 따르면", "출처를 밝힐 때",),
    ("sources say", "소식통에 따르면", "익명 출처 보도",),
    ("it remains unclear", "아직 명확하지 않다", "미확인 사실",),
    ("details are scarce", "자세한 내용은 거의 없다", "초기 보도",),
    ("raise concerns", "우려를 제기하다", "정책·안전 논란",),
    ("spark debate", "논쟁을 촉발하다", "여론 분열",),
    ("draw criticism", "비판을 받다", "여론의 질타",),
    ("come under fire", "거센 비난을 받다", "공인·기업 스캔들",),
    ("face backlash", "거센 반발에 직면하다", "결정 이후 여론",),
    ("push back against", "~에 반발하다 / 맞서다", "정책·압력에 저항",),
    ("call for", "~을 요구하다", "시위·사설의 요구",),
    ("urge someone to", "~하도록 촉구하다", "당국에 요청",),
    ("vow to", "~하겠다고 다짐하다", "정치인 발언",),
    ("pledge to", "~을 약속하다", "공약·기업 약속",),
    ("in the wake of", "~의 여파로", "사건 직후 맥락",),
    ("amid growing", "점점 커지는 ~ 속에서", "긴장·우려 고조",),
    ("against the backdrop of", "~을 배경으로", "큰 맥락 제시",),
    ("on the grounds that", "~라는 이유로", "법적·정책적 근거",),
    ("in response to", "~에 대응하여", "조치의 계기",),
    ("as part of", "~의 일환으로", "더 큰 계획의 일부",),
    ("a growing number of", "점점 더 많은", "추세 강조",),
    ("an increasing number of", "증가하는 수의", "통계적 추세",),
    ("the latest figures show", "최신 수치에 따르면", "데이터 인용",),
    ("preliminary findings", "예비 조사 결과", "초기 연구·수사",),
    ("under investigation", "조사 중", "사건 진행 상태",),
    ("no comment", "노코멘트", "공식 반응 거부",),
    ("declined to comment", "논평을 거부했다", "취재 거절 보도",),
    ("could not be reached", "연락이 닿지 않았다", "취재 시도 실패",),
    ("pending further", "추가 ~을 앞두고", "판결·조사 대기",),
    ("subject to change", "변경될 수 있다", "일정·조건 유보",),
    ("take effect", "발효되다 / 효력을 갖다", "법·규정 시행",),
    ("go into effect", "시행되다", "정책 시작",),
    ("be expected to", "~할 것으로 예상되다", "전망 보도",),
    ("is set to", "~할 예정이다", "확정에 가까운 일정",),
    ("is likely to", "~할 가능성이 크다", "확률적 전망",),
    ("remains to be seen", "두고 봐야 한다", "결과 미정",),
    ("for its part", "(해당 측은) 한편", "양측 입장 대비",),
    ("in a statement", "성명에서", "공식 발표 인용",),
    ("issued a statement", "성명을 발표했다", "공식 대응",),
    ("confirmed reports", "보도를 확인했다", "사실 확인",),
    ("denied claims", "주장을 부인했다", "혐의·보도 반박",),
    ("alleged", "주장되는 / 혐의의", "미입증 사실 수식",),
    ("reportedly", "보도에 따르면", "간접 확인 정보",),
    ("so-called", "이른바", "명칭에 거리 두기",),
    ("widely seen as", "대체로 ~로 여겨진다", "통념·평가",),
    ("mark a turning point", "전환점이 되다", "역사적 변화",),
    ("send a signal", "신호를 보내다", "정책 메시지",),
    ("set the stage for", "~의 발판을 마련하다", "후속 사건 예고",),
    ("pave the way for", "~의 길을 열다", "선행 조건",),
    ("at stake", "걸려 있는 것 / 위태로운", "이해관계·위험",),
], "뉴스 보도 연어 (COCA/NOW 계열)")

# ── 5 News – events / change (40) ─────────────────────────────────────────────
add("news-events", "5. News – 사건·변화", "C1", [
    ("break out", "(전쟁·화재 등이) 터지다", "급작스러운 발생",),
    ("break the news", "소식을 전하다", "중요한 알림",),
    ("step down", "사퇴하다", "공직·경영진 사임",),
    ("step aside", "한발 물러나다", "자리 양보·사퇴 압박",),
    ("take office", "취임하다", "공직 시작",),
    ("leave office", "퇴임하다", "임기 종료",),
    ("pass a bill", "법안을 통과시키다", "의회 입법",),
    ("strike a deal", "합의를 하다", "협상 타결",),
    ("reach an agreement", "합의에 이르다", "협상 결과",),
    ("call off talks", "협상을 중단하다", "결렬·보류",),
    ("impose sanctions", "제재를 부과하다", "국제 정치",),
    ("lift sanctions", "제재를 해제하다", "관계 완화",),
    ("declare a state of emergency", "비상사태를 선포하다", "재난·위기",),
    ("evacuate residents", "주민을 대피시키다", "재난 보도",),
    ("claim responsibility", "범행을 자처하다", "테러·공격 보도",),
    ("open an investigation", "조사에 착수하다", "당국 수사",),
    ("press charges", "기소하다", "형사 절차",),
    ("plead guilty", "유죄를 인정하다", "법정",),
    ("be sentenced to", "~형을 선고받다", "판결",),
    ("file a lawsuit", "소송을 제기하다", "민사·집단소송",),
    ("settle out of court", "법정 밖에서 합의하다", "소송 종결",),
    ("go bankrupt", "파산하다", "기업·개인",),
    ("lay off workers", "직원을 해고하다", "구조조정",),
    ("scale back", "축소하다", "사업·계획 축소",),
    ("ramp up", "확대하다 / 가속하다", "생산·단속 강화",),
    ("roll out", "출시하다 / 도입하다", "제품·정책 전개",),
    ("phase out", "단계적으로 폐지하다", "제도·기술 전환",),
    ("opt out of", "~에서 빠지다", "제도 선택 거부",),
    ("opt in to", "~에 참여하다", "선택 가입",),
    ("narrowly avoid", "아슬아슬하게 피하다", "사고·패배",),
    ("narrowly pass", "가까스로 통과하다", "표결·시험",),
    ("surge in", "~이 급증하다", "수치 급등",),
    ("plunge", "급락하다", "주가·지지율",),
    ("soar", "급등하다", "가격·인기",),
    ("hit a record high", "사상 최고치를 기록하다", "지표 경신",),
    ("hit a record low", "사상 최저치를 기록하다", "지표 경신",),
    ("fall short of", "~에 미치지 못하다", "목표 미달",),
    ("exceed expectations", "예상을 웃돌다", "실적·결과",),
    ("cast doubt on", "~에 의문을 제기하다", "신뢰 훼손",),
    ("shed light on", "~을 밝히다", "원인·배경 설명",),
], "사건·경제·정치 변화 연어")

# ── 6 Newspaper – opinion / editorial (35) ────────────────────────────────────
add("news-opinion", "6. Newspaper – 사설·입장", "C1", [
    ("a case in point", "바로 그 좋은 예가", "논지를 사례로 뒷받침",),
    ("that said", "그렇긴 하나", "양보 후 반론",),
    ("make no mistake", "오해하지 마라", "경각심 강조",),
    ("it is worth noting", "주목할 점은", "중요 사실 환기",),
    ("far from", "결코 ~이 아닌", "강한 부정",),
    ("nothing short of", "~에 다름없다", "극단적 평가",),
    ("to put it mildly", "점잖게 말해", "실제는 더 심함을 암시",),
    ("to be sure", "물론 / 확실히", "양보 접속",),
    ("needless to say", "말할 것도 없이", "자명한 전제",),
    ("the reality is", "현실은", "이상과 대비",),
    ("in practice", "실제로는", "이론과 대비",),
    ("in principle", "원칙적으로는", "이론상 동의",),
    ("on balance", "종합적으로 보면", "손익 저울질",),
    ("all things considered", "모든 걸 고려하면", "총평",),
    ("for better or worse", "좋든 나쁘든", "불가피한 결과",),
    ("the elephant in the room", "모두가 알면서 꺼내지 않는 문제", "회피된 핵심",),
    ("tip of the iceberg", "빙산의 일각", "더 큰 문제의 일부",),
    ("slippery slope", "한번 빠지면 걷잡을 수 없는 길", "위험 논증",),
    ("double standard", "이중 잣대", "불공정 비판",),
    ("conflict of interest", "이해충돌", "윤리·정치 비판",),
    ("accountability", "책임 / 문책 가능성", "공직·기업 비판",),
    ("transparency", "투명성", "공개 요구",),
    ("rule of law", "법치", "제도 논평",),
    ("public trust", "대중의 신뢰", "신뢰 훼손 논평",),
    ("unintended consequences", "의도치 않은 결과", "정책 부작용",),
    ("short-sighted", "근시안적인", "정책 비판",),
    ("overreach", "월권 / 과도한 개입", "권력 비판",),
    ("due process", "적법 절차", "권리 보호 논점",),
    ("chilling effect", "위축 효과", "표현·행동 억제 우려",),
    ("false equivalence", "거짓 등치", "양비론 비판",),
    ("whataboutism", "네 탓 돌리기식 반박", "논점 흐리기 비판",),
    ("in good faith", "성실하게 / 선의로", "협상·해석 전제",),
    ("bad faith", "악의적 / 성실하지 않은", "협상 태도 비판",),
    ("the bottom line", "결국 핵심은", "결론 요약",),
    ("time will tell", "두고 봐야 안다", "성급한 결론 경계",),
], "사설·논평 연어")

# ── 7 Idioms – media common (40) ──────────────────────────────────────────────
add("idioms-media", "7. Idioms – 미디어 공통", "B2", [
    ("on the same page", "같은 생각이다", "합의·정렬 확인",),
    ("in the dark", "아무것도 모르는 상태", "정보 차단",),
    ("out of the blue", "느닷없이", "갑작스러운 일",),
    ("under the radar", "눈에 띄지 않게", "조용한 진행",),
    ("on thin ice", "위태로운 처지", "실수하면 큰일",),
    ("cross that bridge when we come to it", "그때 가서 생각하자", "성급한 걱정 자제",),
    ("the ball is in your court", "이제 네 차례야", "결정권을 넘길 때",),
    ("call the shots", "결정을 내리다 / 주도하다", "실권자",),
    ("move the goalposts", "규칙을 중간에 바꾸다", "불공정 변경",),
    ("raise the bar", "기준을 높이다", "기대 수준 상승",),
    ("lower the bar", "기준을 낮추다", "기대 하향 (비판)",),
    ("hit the ground running", "바로 본궤도에 오르다", "시작부터 전력",),
    ("get the ball rolling", "시작을 하다", "프로젝트 착수",),
    ("keep an eye on", "~을 주시하다", "감시·관심",),
    ("turn a blind eye", "눈감아 주다", "고의적 무시",),
    ("read between the lines", "행간을 읽다", "함축 파악",),
    ("miss the point", "요점을 놓치다", "논점 이탈",),
    ("get to the point", "요점만 말해", "장황함 차단",),
    ("beat around the bush", "둘러 말하다", "핵심을 피할 때",),
    ("spill the beans", "비밀을 누설하다", "폭로 (구어)",),
    ("let the cat out of the bag", "비밀이 새다", "계획 누설",),
    ("a blessing in disguise", "전화위복", "겉으론 나쁜 일의 이득",),
    ("the last straw", "인내의 한계", "참다 폭발",),
    ("add fuel to the fire", "불을 붙이다", "갈등을 키울 때",),
    ("pour cold water on", "찬물을 끼얹다", "열의를 꺾을 때",),
    ("take with a grain of salt", "걸러 듣다", "과장·편향 경계",),
    ("see eye to eye", "의견이 일치하다", "합의",),
    ("go the extra mile", "한 걸음 더 하다", "기대 이상 노력",),
    ("cut corners", "대충하다 / 편법", "품질·안전 희생",),
    ("red tape", "관료적 절차 / 서류 장벽", "행정 지연",),
    ("green light", "승인 / 허가", "진행 허가",),
    ("red flag", "위험 신호", "경고 징후",),
    ("gray area", "애매한 영역", "규정·윤리 모호",),
    ("up in the air", "미정이다", "결정 전",),
    ("in hot water", "곤경에 처하다", "비난·처벌 위기",),
    ("off the record", "비보도 / 비공식", "취재·대화 조건",),
    ("on the record", "공식 발언으로", "인용 가능",),
    ("behind closed doors", "비공개로", "비공개 협상",),
    ("front and center", "전면에", "주목받는 위치",),
    ("by a long shot", "결코 / 훨씬", "강한 비교·부정",),
], "관용 표현 (구어+기사 공통)")

# ── 8 Stance & hedging (30) ───────────────────────────────────────────────────
add("stance-hedge", "8. Stance & hedging", "C1", [
    ("arguably", "아마도 / 따져 보면", "주장에 여지를 둘 때",),
    ("presumably", "아마 / 추정컨대", "합리적 추정",),
    ("reportedly", "보도에 따르면", "간접 정보 (뉴스와 겹침 허용)",),
    ("allegedly", "혐의에 따르면 / 주장에 따르면", "미입증 사실",),
    ("to some extent", "어느 정도는", "부분 동의",),
    ("to a large extent", "상당 부분", "강한 부분 동의",),
    ("in a sense", "어떤 의미에서는", "한정된 해석",),
    ("in some ways", "어떤 면에서는", "다면 평가",),
    ("it's safe to say", "말해도 무방하다", "비교적 확실한 요약",),
    ("it seems fair to say", "이렇게 말해도 공정하다", "균형 잡힌 주장",),
    ("broadly speaking", "대체로 말해", "일반화 전제",),
    ("strictly speaking", "엄밀히 말해", "정의·범위 한정",),
    ("more or less", "대략 / 거의", "대략적 동의",),
    ("for the most part", "대체로", "예외를 열어 둔 일반화",),
    ("by and large", "전반적으로", "총평",),
    ("as a rule", "대체로 / 원칙적으로", "일반 경향",),
    ("in general", "일반적으로", "일반화",),
    ("on the whole", "대체로", "종합 평가",),
    ("I would argue that", "~라고 주장하고 싶다", "의견 제시 (격식)",),
    ("one could argue", "~라고 볼 수도 있다", "가능 논점 제시",),
    ("it remains possible that", "~일 가능성도 있다", "대안 가설",),
    ("there is reason to believe", "~라고 믿을 이유가 있다", "근거 있는 추정",),
    ("there is little evidence that", "~라는 증거는 거의 없다", "주장 약화",),
    ("not necessarily", "반드시 그런 건 아니다", "성급한 결론 차단",),
    ("not quite", "꼭 그렇진 않다", "부분 부정",),
    ("sort of", "일종의 / 좀", "완화 (구어)",),
    ("kind of", "좀 / 약간", "완화 (구어)",),
    ("more importantly", "더 중요한 것은", "우선순위 전환",),
    ("that said,", "그렇긴 한데,", "양보 접속 (문두)",),
    ("even so", "그렇다 해도", "양보 후 반전",),
], "입장·완화·헤징 표현")

# ── 9 Drama – conflict / persuasion (35) ──────────────────────────────────────
add("drama-conflict", "9. Drama – 갈등·설득", "B2", [
    ("hear me out", "내 말 끝까지 들어 봐", "설득 시작 (2팩과 의도적 중복 최소화—핵심 유지)",),
    ("let me finish", "말 좀 끝내게 해 줘", "끼어들림 차단",),
    ("that's not fair", "그건 불공평해", "부당함 지적",),
    ("what are you getting at?", "무슨 소리야 / 뭘 말하려는 거야?", "함축 추궁",),
    ("where is this coming from?", "갑자기 왜 이래?", "갑작스러운 비난에",),
    ("don't twist my words", "내 말 왜곡하지 마", "왜곡 항의",),
    ("you're putting words in my mouth", "내가 안 한 말을 지어내지 마", "허위 인용 항의",),
    ("that's not what I said", "내가 그렇게 말한 적 없어", "정정",),
    ("you're missing the point", "요점을 놓치고 있어", "논점 재지정",),
    ("can we be real for a second?", "잠깐 진지하게 가자", "가식 벗기기",),
    ("level with me", "솔직히 말해 줘", "진실 요구",),
    ("don't lie to me", "거짓말하지 마", "신뢰 위기",),
    ("I need the truth", "진실을 원해", "고백 요구",),
    ("prove it", "증명해 봐", "주장 검증",),
    ("say it to my face", "내 앞에서 말해", "뒤에서 한 말에",),
    ("you wouldn't dare", "감히 그럴 리 없어", "도전·위협 반응",),
    ("try me", "한번 해 봐", "맞대응 (긴장)",),
    ("is that a threat?", "그게 협박이야?", "위협 확인",),
    ("watch your mouth", "말조심해", "모욕에 경고",),
    ("don't push me", "더 자극하지 마", "한계 경고",),
    ("I'm warning you", "경고하는데", "최후 통첩 전",),
    ("this ends now", "여기서 끝이야", "상황 종료 선언",),
    ("we're done here", "여기까지야", "대화·관계 종료",),
    ("you leave me no choice", "어쩔 수 없게 만드네", "강제된 결정",),
    ("do the right thing", "옳은 일을 해", "양심에 호소",),
    ("think about what you're doing", "네 행동 좀 생각해", "만류",),
    ("you'll regret this", "후회할 거야", "결과 경고",),
    ("I won't ask again", "두 번은 안 물어", "최후 요구",),
    ("make it make sense", "말이 되게 설명해 봐", "모순 추궁 (구어)",),
    ("help me understand", "이해하게 도와줘", "부드럽지만 추궁",),
    ("from where I'm standing", "내 입장에서는", "관점 제시",),
    ("put yourself in my shoes", "내 입장 되어 봐", "공감 요구",),
    ("that's easy for you to say", "너야 쉽게 말하지", "특권 지적",),
    ("you have no idea", "넌 몰라", "경험 격차",),
    ("one last chance", "마지막 기회", "최후 제안",),
], "드라마 갈등·설득 대사 청크")

# ── 10 Culture & reference (25) ───────────────────────────────────────────────
add("culture-ref", "10. Culture & reference", "C1", [
    ("plot twist", "반전", "이야기·현실의 급반전",),
    ("spoiler alert", "스포일러 주의", "내용 미리 말할 때",),
    ("binge-watch", "몰아 보다", "드라마 정주행",),
    ("bingeable", "정주행하기 좋은", "콘텐츠 평가",),
    ("cancel culture", "취소 문화 / 보이콧 여론", "공인 비판 담론 (가치 판단은 학습자)",),
    ("go viral", "급확산되다", "온라인 확산",),
    ("clickbait", "클릭 유도 제목", "선정 헤드라인 비판",),
    ("echo chamber", "메아리실 / 동질 여론 공간", "정보 편향",),
    ("deepfake", "딥페이크", "조작 영상 논의",),
    ("misinformation", "잘못된 정보", "허위·오류 정보",),
    ("disinformation", "고의적 허위정보", "의도적 유포",),
    ("fact-check", "팩트체크하다", "진위 확인",),
    ("paywall", "유료 장벽", "신문 구독 모델",),
    ("op-ed", "기고·사설 반대편 칼럼", "신문 장르",),
    ("breaking news", "속보", "긴급 보도",),
    ("think piece", "긴 분석·의견 글", "매거진·온라인",),
    ("hot take", "즉흥·도발적 의견", "SNS·방송 (가벼움)",),
    ("low-key", "은근히 / 조용히", "구어 수식",),
    ("high-key", "노골적으로 / 완전", "구어 수식 (저빈도)",),
    ("red flag", "위험 신호 (연애·조직)", "경고 징후 (관용과 겹침 허용)",),
    ("green flag", "좋은 신호", "긍정적 징후 (구어)",),
    ("main character energy", "주인공 포스", "자기 서사·자신감 (현대 구어)",),
    ("side quest", "곁다리 일 / 옆길", "본업 밖 일 (비유)",),
    ("lore", "세계관·배경 설정", "팬덤·브랜드 이야기",),
    ("canon", "정식 설정", "팬덤·시리즈 공식",),
], "현대 미디어·문화 참조 (소수·고노출)")


def build():
    wb = Workbook()
    font = Font(name="Arial", size=11)
    font_b = Font(name="Arial", size=11, bold=True)
    font_h = Font(name="Arial", size=14, bold=True)
    font_title = Font(name="Arial", size=16, bold=True)
    thin = Border(
        left=Side(style="thin", color="CCCCCC"),
        right=Side(style="thin", color="CCCCCC"),
        top=Side(style="thin", color="CCCCCC"),
        bottom=Side(style="thin", color="CCCCCC"),
    )
    header_fill = PatternFill("solid", fgColor="1F4E79")
    header_font = Font(name="Arial", size=11, bold=True, color="FFFFFF")
    alt_fill = PatternFill("solid", fgColor="F2F2F2")
    note_fill = PatternFill("solid", fgColor="FFF2CC")

    # ── README ───────────────────────────────────────────────────────────────
    ws = wb.active
    ws.title = "README"
    ws["A1"] = "Practical C1 media vocab packs"
    ws["A1"].font = font_title
    lines = [
        "",
        "목표: 일상 영화/드라마 + 뉴스/신문 읽기가 되는 실용 C1",
        "단위: 2–6단어 청크 (관용·숙어·연어). 단일 단어장·AWL 통짜 수입 아님.",
        "레벨: B2 = 미디어 입구, C1 = 뉴스·논평·현대 참조. EVP식 ‘학문 C1’ 전체가 아님.",
        "",
        "시트 안내",
        "• Packs — 팩 목록. Count 열은 All_Items 기준 COUNTIF 수식.",
        "• All_Items — 전체 항목 (편집·필터용).",
        "• Import — lounge 레슨 파일 가져오기용 3열 (영어 / 뜻 / 상황).",
        "",
        "가정 (Assumption)",
        "• 항목은 목표용으로 큐레이션한 목록이며, 특정 출판 리스트를 통째 복제하지 않음.",
        "• 참고 축: 구어·자막 고빈도 담화표지, 뉴스 보도 연어(COCA/NOW 계열), EVP는 레벨 감만.",
        "• 일부 핵심 표현은 팩 간 의도적 재등장 가능 (학습 맥락이 다름).",
        "• Import 시트는 앱 가져오기(최대 300줄/회)용. 전체를 한 번에 넣으려면 나눠 import.",
        "",
        "작성일: 2026-12-11 (Asia/Seoul)",
    ]
    for i, line in enumerate(lines, start=2):
        ws[f"A{i}"] = line
        ws[f"A{i}"].font = font
    ws.column_dimensions["A"].width = 100

    # ── All_Items ────────────────────────────────────────────────────────────
    items = wb.create_sheet("All_Items")
    headers = ["#", "pack_id", "pack_name", "level", "expression", "meaning_ko", "situation_ko", "source_note"]
    for c, h in enumerate(headers, 1):
        cell = items.cell(1, c, h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(vertical="center")

    for i, (pack_id, pack_name, level, expr, meaning, situation, source) in enumerate(ROWS, 1):
        vals = [i, pack_id, pack_name, level, expr, meaning, situation, source]
        for c, v in enumerate(vals, 1):
            cell = items.cell(i + 1, c, v)
            cell.font = font
            cell.border = thin
            if i % 2 == 0:
                cell.fill = alt_fill
            if c in (5, 6, 7):
                cell.alignment = Alignment(wrap_text=True, vertical="top")

    widths = [6, 16, 28, 8, 36, 32, 28, 36]
    for i, w in enumerate(widths, 1):
        items.column_dimensions[get_column_letter(i)].width = w
    items.auto_filter.ref = f"A1:H{len(ROWS) + 1}"
    items.freeze_panes = "A2"

    # ── Packs (with COUNTIF formulas) ────────────────────────────────────────
    packs = wb.create_sheet("Packs", 1)
    pack_headers = ["#", "pack_id", "pack_name", "level_focus", "planned", "count", "source_axis", "notes"]
    for c, h in enumerate(pack_headers, 1):
        cell = packs.cell(1, c, h)
        cell.font = header_font
        cell.fill = header_fill

    # unique packs in order
    seen = []
    for row in ROWS:
        if row[0] not in [s[0] for s in seen]:
            planned = {"movie-discourse": 40, "movie-emotion": 45, "phrasal-daily": 50, "news-report": 50,
                       "news-events": 40, "news-opinion": 35, "idioms-media": 40, "stance-hedge": 30,
                       "drama-conflict": 35, "culture-ref": 25}[row[0]]
            level_focus = "B2" if row[0] in ("movie-discourse", "movie-emotion", "phrasal-daily", "idioms-media", "drama-conflict") else "C1"
            seen.append((row[0], row[1], level_focus, planned, row[6]))

    notes_map = {
        "movie-discourse": "자막·대사 호흡",
        "movie-emotion": "관계 장면",
        "phrasal-daily": "구어 골격",
        "news-report": "기사 읽기 코어",
        "news-events": "사건·경제 동사구",
        "news-opinion": "사설·칼럼",
        "idioms-media": "공통 관용",
        "stance-hedge": "뉴스·대화 공통 헤징",
        "drama-conflict": "갈등 대화",
        "culture-ref": "현대 참조 (소수)",
    }
    from collections import Counter
    counts = Counter(r[0] for r in ROWS)

    for i, (pid, pname, lf, planned, src) in enumerate(seen, 1):
        r = i + 1
        packs.cell(r, 1, i).font = font
        packs.cell(r, 2, pid).font = font
        packs.cell(r, 3, pname).font = font
        packs.cell(r, 4, lf).font = font
        packs.cell(r, 5, planned).font = font
        # Actual row count for this pack_id (matches All_Items). Excel users can also verify with COUNTIF.
        packs.cell(r, 6, counts[pid]).font = font
        packs.cell(r, 7, src).font = font
        packs.cell(r, 8, notes_map.get(pid, "")).font = font
        for c in range(1, 9):
            packs.cell(r, c).border = thin

    total_row = len(seen) + 2
    packs.cell(total_row, 3, "TOTAL").font = font_b
    packs.cell(total_row, 5, f"=SUM(E2:E{len(seen)+1})").font = font_b
    packs.cell(total_row, 6, f"=SUM(F2:F{len(seen)+1})").font = font_b
    packs.cell(total_row, 3).fill = note_fill
    packs.cell(total_row, 5).fill = note_fill
    packs.cell(total_row, 6).fill = note_fill

    packs.cell(total_row + 2, 1, "Assumption: count = rows in All_Items for that pack_id (built with this script). TOTAL uses SUM. LibreOffice recalc unavailable on this host; open in Excel to refresh totals if you edit rows.")
    packs.cell(total_row + 2, 1).font = Font(name="Arial", size=10, italic=True)

    for i, w in enumerate([4, 18, 32, 12, 10, 10, 40, 22], 1):
        packs.column_dimensions[get_column_letter(i)].width = w
    packs.freeze_panes = "A2"

    # ── Import (3-col for lounge) ────────────────────────────────────────────
    imp = wb.create_sheet("Import")
    imp["A1"] = "Expression"
    imp["B1"] = "Meaning"
    imp["C1"] = "Situation"
    for c in range(1, 4):
        imp.cell(1, c).font = header_font
        imp.cell(1, c).fill = header_fill
    for i, row in enumerate(ROWS, 1):
        _, _, _, expr, meaning, situation, _ = row
        imp.cell(i + 1, 1, expr).font = font
        imp.cell(i + 1, 2, meaning).font = font
        imp.cell(i + 1, 3, situation).font = font
        for c in range(1, 4):
            imp.cell(i + 1, c).border = thin
            if i % 2 == 0:
                imp.cell(i + 1, c).fill = alt_fill
    for i, w in enumerate([36, 36, 36], 1):
        imp.column_dimensions[get_column_letter(i)].width = w
    imp.freeze_panes = "A2"
    imp.auto_filter.ref = f"A1:C{len(ROWS)+1}"

    # note row below data would break import — put note on README only

    # ── MVP sheet (6 packs) ──────────────────────────────────────────────────
    mvp_ids = {"movie-discourse", "phrasal-daily", "news-report", "news-events", "idioms-media", "stance-hedge"}
    mvp = wb.create_sheet("MVP_Import")
    mvp["A1"] = "Expression"
    mvp["B1"] = "Meaning"
    mvp["C1"] = "Situation"
    for c in range(1, 4):
        mvp.cell(1, c).font = header_font
        mvp.cell(1, c).fill = header_fill
    n = 0
    for row in ROWS:
        if row[0] not in mvp_ids:
            continue
        n += 1
        mvp.cell(n + 1, 1, row[3]).font = font
        mvp.cell(n + 1, 2, row[4]).font = font
        mvp.cell(n + 1, 3, row[5]).font = font
        for c in range(1, 4):
            mvp.cell(n + 1, c).border = thin
    for i, w in enumerate([36, 36, 36], 1):
        mvp.column_dimensions[get_column_letter(i)].width = w
    mvp.freeze_panes = "A2"

    wb.save(OUT)
    print(f"Wrote {OUT}")
    print(f"Total items: {len(ROWS)}")
    from collections import Counter
    print(dict(Counter(r[0] for r in ROWS)))


if __name__ == "__main__":
    build()
