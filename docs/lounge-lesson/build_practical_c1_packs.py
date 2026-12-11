# -*- coding: utf-8 -*-
"""Build practical upper-intermediate / advanced (B2+/C1) media vocab packs.

Focus: movie/drama nuance, news & newspaper collocations, idioms that carry load.
Excludes A2–B1 discourse fillers (I mean, you know, come on, well, fine…).
"""
from pathlib import Path
from collections import Counter
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, Border, Side, PatternFill
from openpyxl.utils import get_column_letter

OUT = Path(__file__).with_name("practical-c1-media-vocab-packs.xlsx")
ROWS: list[tuple[str, str, str, str, str, str, str]] = []


def add(pack_id: str, pack_name: str, level: str, items: list[tuple[str, str, str]], source: str):
    for expr, meaning, situation in items:
        ROWS.append((pack_id, pack_name, level, expr, meaning, situation, source))


# ── 1 Spoken advanced – stance & nuance (movie/drama) ─────────────────────────
add("spoken-nuance", "1. Spoken – 뉘앙스·입장 (영화·드라마)", "C1", [
    ("that's beside the point", "그건 요점이 아니야", "논점을 되돌릴 때"),
    ("you're splitting hairs", "말꼬리 잡는 거야", "지나친 구분에"),
    ("don't put words in my mouth", "내가 안 한 말 지어내지 마", "왜곡 항의"),
    ("that came out wrong", "말이 잘못 나갔어", "실언 수습"),
    ("I stand corrected", "내가 잘못 알았어", "정정 인정 (다소 격식)"),
    ("fair enough, but", "일리는 있는데", "부분 수긍 후 반론"),
    ("I'll give you that", "그건 인정할게", "일부만 양보"),
    ("you're not wrong", "틀린 말은 아니야", "완전 동의는 아닐 때"),
    ("I take your point", "네 말은 알겠어", "논점 수용"),
    ("with all due respect", "죄송하지만 / 존중은 하는데", "반박 앞 완충"),
    ("let's not go there", "그 얘기는 하지 말자", "민감 주제 회피"),
    ("that's a low blow", "치사한 공격이야", "인신공격에"),
    ("you're out of line", "선 넘었어", "말·행동 경계"),
    ("I wouldn't go that far", "그렇게까지는 안 가겠어", "과장 견제"),
    ("two can play at that game", "그러면 나도 그렇게 할게", "맞대응"),
    ("save it", "그 말 됐어 / 집어치워", "변명·설교 거절"),
    ("spare me", "그만해 / 듣기도 싫다", "위선·설교에"),
    ("get real", "현실적으로 말해", "허풍 끊기"),
    ("read the room", "분위기 좀 파악해", "분위기 못 읽을 때"),
    ("that's rich coming from you", "네가 그런 말 할 처지야?", "위선 지적"),
    ("don't flatter yourself", "착각하지 마", "자만 견제"),
    ("you asked for it", "자업자득이야", "결과 책임 돌리기"),
    ("I rest my case", "내 말은 그게 다야 / 입증 끝", "논증 마무리"),
    ("enough with the", "~은 이제 그만", "반복 행동 중단"),
    ("cut to the chase", "요점만 말해", "장황함 차단"),
    ("don't sugarcoat it", "돌려 말하지 마", "직설 요구"),
    ("give it to me straight", "솔직히 말해 줘", "나쁜 소식 각오"),
    ("I'm not buying it", "그 말 안 믿어", "변명 거절"),
    ("that tracks", "그럴 만하네 / 말이 돼", "설명과 일치 (구어)"),
    ("say more", "더 말해 봐", "짧은 심화 유도"),
    ("circle back to that", "그걸로 다시 돌아오자", "화제 보류 후 재개"),
    ("park that for a second", "그건 잠깐 미뤄 두자", "우선순위 정리"),
    ("we're talking past each other", "서로 다른 얘기를 하고 있어", "소통 엇갈림"),
    ("that's not what this is about", "지금 문제는 그게 아니야", "본질 재지정"),
    ("I hear you, and", "네 말은 들었고", "경청 후 반전"),
], "구어 상급 입장·뉘앙스 (쉬운 담화표지 제외)")

# ── 2 Spoken – conflict & persuasion ──────────────────────────────────────────
add("spoken-conflict", "2. Spoken – 갈등·설득", "C1", [
    ("hear me out", "끝까지 들어 봐", "설득 전 청취 요청"),
    ("don't twist my words", "말 왜곡하지 마", "인용 왜곡"),
    ("what are you getting at?", "뭘 말하려는 거야?", "함축 추궁"),
    ("where is this coming from?", "갑자기 왜 이래?", "갑작스러운 비난"),
    ("you're missing the forest for the trees", "큰 그림을 놓치고 있어", "지엽 집착"),
    ("that's easy for you to say", "너야 쉽게 말하지", "특권 지적"),
    ("put yourself in my shoes", "내 입장이 되어 봐", "공감 요구"),
    ("from where I'm standing", "내 입장에서는", "관점 제시"),
    ("you leave me no choice", "어쩔 수 없게 만드네", "강제된 결정"),
    ("draw a line in the sand", "여기서 선을 긋는다", "최후 경계"),
    ("this ends now", "여기서 끝이야", "상황 종료"),
    ("we're past that", "그건 이미 지난 일이야", "재논쟁 거절"),
    ("don't make this about you", "네 이야기로 끌어가지 마", "자기중심 차단"),
    ("own it", "인정해 / 책임져", "책임 요구"),
    ("take accountability", "책임을 져", "책임 추궁"),
    ("walk me through it", "처음부터 설명해 봐", "논리 검증"),
    ("make it make sense", "말이 되게 설명해", "모순 추궁"),
    ("help me understand", "이해하게 도와줘", "부드러운 추궁"),
    ("level with me", "솔직히 말해 줘", "진실 요구"),
    ("don't insult my intelligence", "날 바보로 만들지 마", "허위 설명에"),
    ("you crossed a line", "선을 넘었어", "관계 위기"),
    ("I won't ask again", "두 번은 안 물어", "최후 요구"),
    ("one last chance", "마지막 기회", "최후 제안"),
    ("that's not negotiable", "그건 협상 불가야", "조건 고정"),
    ("meet me halfway", "서로 양보하자", "타협 제안"),
    ("take it or leave it", "받든가 말든가", "최종 제안"),
    ("I'm calling your bluff", "허세인 거 다 알아", "허풍 간파"),
    ("you've made your bed", "네가 자초한 일이야", "결과 책임"),
    ("burn that bridge", "관계를 끊다", "돌이킬 수 없는 결별"),
    ("bridge that gap", "간극을 메우다", "화해·합의"),
], "드라마·영화 갈등 설득 청크")

# ── 3 Phrasal / multi-word (upper) ────────────────────────────────────────────
add("phrasal-upper", "3. Phrasal – 상급 구동사·연어", "C1", [
    ("talk someone into", "~을 설득해 ~하게 하다", "설득 성공"),
    ("talk someone out of", "~하지 말라고 설득하다", "만류"),
    ("zero in on", "~에 초점을 맞추다", "핵심 좁히기"),
    ("home in on", "~을 정확히 겨냥하다", "문제 원인"),
    ("gloss over", "대충 넘기다 / 얼버무리다", "불편한 사실"),
    ("paper over", "덮어 가리다", "균열·갈등 임시 봉합"),
    ("brush off", "무시하다 / 일축하다", "항의·경고"),
    ("brush aside", "가볍게 치우다", "반대 의견"),
    ("play down", "축소해 말하다", "사안의 중요도"),
    ("play up", "과장해 부각하다", "언론·정치"),
    ("walk back", "(발언을) 철회·완화하다", "공인 발언 수습"),
    ("double down on", "~을 더 밀어붙이다", "비판에도 강경"),
    ("lean into", "~을 적극 받아들이며 밀다", "논란·역할"),
    ("call out", "공개 비판하다", "잘못 지적"),
    ("call someone out on", "~에 대해 따지다", "위선·거짓말"),
    ("backtrack on", "~에서 발을 빼다", "약속·입장"),
    ("cave in to", "~에 굴복하다", "압력"),
    ("cave under pressure", "압박에 무너지다", "협상·취조"),
    ("crack down on", "~을 단속하다", "당국 조치"),
    ("clamp down on", "~을 강력 규제하다", "단속 강화"),
    ("phase out", "단계적으로 폐지하다", "제도·기술"),
    ("phase in", "단계적으로 도입하다", "새 규정"),
    ("roll out", "본격 도입·출시하다", "정책·제품"),
    ("roll back", "되돌리다 / 철회하다", "규제·개혁"),
    ("scale back", "축소하다", "사업·계획"),
    ("ramp up", "가속·확대하다", "생산·단속"),
    ("shore up", "떠받치다 / 보강하다", "지지·재정"),
    ("prop up", "억지로 유지하다", "정권·시장"),
    ("weed out", "가려내 제거하다", "부적격·오류"),
    ("root out", "뿌리 뽑다", "부패·위협"),
    ("fend off", "물리치다 / 막다", "공격·비판"),
    ("ward off", "막아내다", "위험·질병 비유"),
    ("shrug off", "대수롭지 않게 넘기다", "비판·부상"),
    ("live down", "오명을 씻다", "과거 실수"),
    ("live up to", "~에 걸맞게 하다", "기대·명성"),
    ("measure up to", "~에 미치다", "기준 비교"),
    ("come down hard on", "~을 엄히 다루다", "처벌·질책"),
    ("hit back at", "~에 반격하다", "언론·정치"),
    ("lash out at", "~에게 분통을 터뜨리다", "감정 폭발"),
    ("single out", "콕 집어 지목하다", "비난·칭찬"),
    ("rule out", "배제하다", "가능성"),
    ("factor in", "~을 고려에 넣다", "계산·판단"),
    ("account for", "~을 설명하다 / 차지하다", "원인·비율"),
    ("hinge on", "~에 달려 있다", "핵심 조건"),
    ("boil down to", "결국 ~의 문제다", "요약"),
    ("come down to", "결국 ~로 귀결되다", "핵심"),
    ("get away with", "처벌 없이 넘어가다", "잘못"),
    ("own up to", "~을 자백·인정하다", "잘못"),
    ("face up to", "~에 맞서 받아들이다", "현실"),
    ("stand up to", "~에 맞서다", "압력·괴롭힘"),
], "상급 구동사·동사 연어")

# ── 4 News reporting ──────────────────────────────────────────────────────────
add("news-report", "4. News – 보도 골격", "C1", [
    ("come under fire", "거센 비난을 받다", "공인·기업"),
    ("face mounting pressure", "가중되는 압력에 직면하다", "사퇴·수사"),
    ("draw sharp criticism", "날 선 비판을 받다", "여론"),
    ("spark a backlash", "거센 반발을 촉발하다", "결정 이후"),
    ("prompt an outcry", "공분을 일으키다", "사건 보도"),
    ("raise red flags", "위험 신호를 울리다", "감사·안전"),
    ("sound the alarm", "경종을 울리다", "위기 경고"),
    ("cast doubt on", "~에 의문을 던지다", "신뢰"),
    ("shed light on", "~을 밝히다", "원인·배경"),
    ("in the wake of", "~의 여파로", "사건 직후"),
    ("amid growing concerns", "커지는 우려 속에", "추세"),
    ("against the backdrop of", "~을 배경으로", "거시 맥락"),
    ("on the grounds that", "~라는 이유로", "법적·정책"),
    ("in a bid to", "~하기 위한 시도로", "목적"),
    ("in an effort to", "~하려는 노력의 일환으로", "조치"),
    ("it remains to be seen", "두고 봐야 한다", "결과 미정"),
    ("details remain scarce", "자세한 내용은 아직 부족하다", "초기 보도"),
    ("could not be independently verified", "독자 확인은 되지 않았다", "신중 보도"),
    ("declined to comment", "논평을 거부했다", "공식 반응"),
    ("spoke on condition of anonymity", "익명을 조건으로 말했다", "취재원"),
    ("according to people familiar with the matter", "사안에 정통한 이들에 따르면", "익명 취재"),
    ("a person briefed on the matter", "내용을 브리핑받은 관계자", "익명"),
    ("pending further review", "추가 검토를 앞두고", "결정 보류"),
    ("subject to approval", "승인에 따라", "조건부"),
    ("take effect", "발효되다", "법·규정"),
    ("be set to", "~할 예정이다", "확정에 가까운 일정"),
    ("be poised to", "~할 태세다", "임박"),
    ("be widely expected to", "~할 것으로 널리 예상되다", "전망"),
    ("mark a turning point", "전환점이 되다", "역사적 변화"),
    ("send a clear signal", "분명한 신호를 보내다", "정책 메시지"),
    ("set the stage for", "~의 발판을 마련하다", "후속"),
    ("pave the way for", "~의 길을 열다", "선행"),
    ("at stake", "걸려 있는 것", "이해관계"),
    ("hang in the balance", "향방이 불확실하다", "결과 대기"),
    ("leave the door open to", "~의 여지를 남기다", "협상"),
    ("rule nothing out", "어떤 가능성도 배제하지 않다", "옵션 유지"),
    ("stop short of", "~까지는 하지 않다", "한계선"),
    ("fall short of", "~에 미치지 못하다", "목표"),
    ("exceed expectations", "예상을 웃돌다", "실적"),
    ("fuel speculation", "추측을 부추기다", "루머"),
    ("quash rumors", "소문을 잠재우다", "공식 부인"),
    ("walk a fine line", "아슬아슬한 균형을 잡다", "입장"),
    ("strike a delicate balance", "미묘한 균형을 맞추다", "정책"),
    ("come to light", "드러나다", "사실 폭로"),
    ("come under scrutiny", "면밀한 조사·감시를 받다", "감사"),
], "뉴스 보도 연어 (B2+~C1)")

# ── 5 News events / institutions ──────────────────────────────────────────────
add("news-events", "5. News – 사건·제도·경제", "C1", [
    ("step down", "사퇴하다", "공직·경영"),
    ("step aside", "한발 물러나다", "사퇴 압박"),
    ("tender one's resignation", "사표를 내다", "격식"),
    ("be sworn in", "취임 선서를 하다", "공직"),
    ("pass a bill", "법안을 통과시키다", "의회"),
    ("table a bill", "법안을 상정하다", "의회 (지역에 따라 보류 뜻도)"),
    ("strike a deal", "합의를 하다", "협상"),
    ("broker a deal", "합의를 중재하다", "제3자"),
    ("reach an impasse", "교착 상태에 이르다", "협상"),
    ("break the deadlock", "교착을 깨다", "협상"),
    ("impose sanctions", "제재를 부과하다", "국제"),
    ("ease sanctions", "제재를 완화하다", "외교"),
    ("declare a state of emergency", "비상사태를 선포하다", "위기"),
    ("claim responsibility for", "~에 대한 범행을 자처하다", "공격"),
    ("open a probe into", "~에 대한 조사에 착수하다", "수사"),
    ("launch an investigation", "조사에 나서다", "당국"),
    ("press charges", "기소하다", "형사"),
    ("drop the charges", "기소를 취하하다", "검찰"),
    ("plead guilty to", "~에 대해 유죄를 인정하다", "법정"),
    ("be sentenced to", "~형을 선고받다", "판결"),
    ("file a lawsuit against", "~을 상대로 소송하다", "민사"),
    ("settle out of court", "법정 밖 합의하다", "소송"),
    ("seek damages", "손해배상을 청구하다", "소송"),
    ("go bankrupt", "파산하다", "기업"),
    ("file for bankruptcy", "파산 신청을 하다", "절차"),
    ("lay off staff", "인력을 해고하다", "구조조정"),
    ("slash jobs", "일자리를 대폭 줄이다", "감원"),
    ("hit a record high", "사상 최고치를 기록하다", "지표"),
    ("hit a record low", "사상 최저치를 기록하다", "지표"),
    ("soar", "급등하다", "가격·지지율"),
    ("plunge", "급락하다", "시장"),
    ("narrowly avoid", "아슬아슬하게 피하다", "사고·패배"),
    ("narrowly pass", "가까스로 통과하다", "표결"),
    ("win by a landslide", "압도적 표차로 이기다", "선거"),
    ("concede defeat", "패배를 인정하다", "선거"),
    ("call a snap election", "조기 총선을 실시하다", "정치"),
    ("form a coalition", "연정을 구성하다", "의회"),
    ("hold a referendum", "국민투표를 실시하다", "제도"),
    ("invoke emergency powers", "비상 권한을 발동하다", "위기"),
    ("veto a bill", "법안에 거부권을 행사하다", "행정"),
], "사건·정치·경제 동사구")

# ── 6 Newspaper opinion ───────────────────────────────────────────────────────
add("news-opinion", "6. Newspaper – 사설·논평", "C1", [
    ("a case in point", "바로 그 좋은 예가", "논지 사례"),
    ("make no mistake", "오해하지 마라", "경각심"),
    ("it is worth noting that", "주목할 점은", "환기"),
    ("nothing short of", "~에 다름없다", "강한 평가"),
    ("far from", "결코 ~이 아닌", "강한 부정"),
    ("to put it mildly", "점잖게 말해", "실제는 더 심함"),
    ("the elephant in the room", "모두가 피한 핵심 문제", "회피된 논점"),
    ("the tip of the iceberg", "빙산의 일각", "더 큰 문제"),
    ("a slippery slope", "걷잡을 수 없는 길", "위험 논증"),
    ("a double standard", "이중 잣대", "불공정"),
    ("a conflict of interest", "이해충돌", "윤리"),
    ("unintended consequences", "의도치 않은 결과", "정책 부작용"),
    ("a chilling effect", "위축 효과", "표현·행동 억제"),
    ("false equivalence", "거짓 등치", "양비론"),
    ("whataboutism", "네 탓 돌리기식 반박", "논점 흐리기"),
    ("in good faith", "성실·선의로", "협상 전제"),
    ("in bad faith", "악의적으로", "태도 비판"),
    ("short-sighted", "근시안적인", "정책 비판"),
    ("overreach", "월권·과도한 개입", "권력"),
    ("due process", "적법 절차", "권리"),
    ("the rule of law", "법치", "제도"),
    ("public trust", "대중의 신뢰", "신뢰 훼손"),
    ("accountability", "책임·문책 가능성", "공직"),
    ("transparency", "투명성", "공개 요구"),
    ("on balance", "종합적으로 보면", "손익"),
    ("all things considered", "모든 걸 고려하면", "총평"),
    ("for better or worse", "좋든 나쁘든", "불가피"),
    ("to be sure", "물론", "양보 접속"),
    ("that said", "그렇긴 하나", "양보 후 반론"),
    ("even so", "그렇다 해도", "반전"),
    ("be that as it may", "그렇다 하더라도", "격식 양보"),
    ("the bottom line is", "결국 핵심은", "결론"),
    ("time will tell", "두고 봐야 안다", "성급함 경계"),
    ("a far cry from", "~와는 거리가 멀다", "대조"),
    ("no means of", "~할 방법이 없다", "불가능"),
    ("by no means", "결코 ~이 아니다", "강한 부정"),
    ("in and of itself", "그 자체만으로", "한정"),
    ("to the extent that", "~하는 한 / ~할 정도로", "조건·정도"),
    ("insofar as", "~하는 한에 있어서", "격식 조건"),
    ("notwithstanding", "~에도 불구하고", "격식"),
], "사설·칼럼 논증 연어")

# ── 7 Idioms – media weight ───────────────────────────────────────────────────
add("idioms-weight", "7. Idioms – 미디어 중량감", "C1", [
    ("move the goalposts", "규칙을 중간에 바꾸다", "불공정"),
    ("raise the bar", "기준을 높이다", "기대"),
    ("lower the bar", "기준을 낮추다", "기대 하향"),
    ("the ball is in your court", "이제 네 차례다", "결정권"),
    ("call the shots", "실권을 쥐다", "주도"),
    ("behind closed doors", "비공개로", "협상"),
    ("off the record", "비보도", "취재"),
    ("on the record", "공식 발언으로", "인용"),
    ("under the radar", "눈에 안 띄게", "조용한 진행"),
    ("on thin ice", "위태롭다", "실수 위기"),
    ("in hot water", "곤경에 처하다", "비난"),
    ("out of the woods", "고비를 넘기다", "위기 탈출"),
    ("a blessing in disguise", "전화위복", "겉보기 불행"),
    ("the last straw", "인내의 한계", "폭발 직전"),
    ("add fuel to the fire", "불을 붙이다", "갈등 증폭"),
    ("pour cold water on", "찬물을 끼얹다", "열의 차단"),
    ("take with a grain of salt", "걸러 듣다", "과장 경계"),
    ("read between the lines", "행간을 읽다", "함축"),
    ("beat around the bush", "둘러 말하다", "핵심 회피"),
    ("cut corners", "대충·편법으로 하다", "품질·안전"),
    ("go the extra mile", "한 걸음 더 하다", "기대 이상"),
    ("red tape", "관료적 서류 장벽", "행정 지연"),
    ("gray area", "애매한 영역", "규정 모호"),
    ("green light", "진행 허가", "승인"),
    ("red flag", "위험 신호", "경고"),
    ("hit the ground running", "시작부터 본궤도", "착수"),
    ("get the ball rolling", "일을 시작하다", "착수"),
    ("turn a blind eye", "눈감아 주다", "고의 무시"),
    ("sweep under the rug", "덮어두다", "스캔들"),
    ("air one's dirty laundry", "치부를 공개하다", "내부 폭로"),
    ("throw under the bus", "희생양으로 삼다", "책임 전가"),
    ("fall on one's sword", "책임을 지고 물러나다", "사퇴"),
    ("kick the can down the road", "결정을 미루다", "정치"),
    ("open a can of worms", "골치 아픈 문제를 열다", "부작용"),
    ("tip the scales", "균형을 기울이다", "승패"),
    ("have the upper hand", "우위를 점하다", "협상"),
    ("level the playing field", "공정한 조건을 만들다", "경쟁"),
    ("change the game", "판을 바꾸다", "혁신·충격"),
    ("a shot across the bow", "경고성 일격", "위협 신호"),
    ("the writing on the wall", "이미 보이는 결말", "예고된 실패"),
], "관용 – 뉴스·드라마 공통 중량")

# ── 8 Stance & hedging (advanced) ─────────────────────────────────────────────
add("stance-hedge", "8. Stance & hedging – 상급", "C1", [
    ("arguably", "따져 보면 / 아마도", "여지 있는 주장"),
    ("presumably", "추정컨대", "합리적 추정"),
    ("allegedly", "혐의·주장에 따르면", "미입증"),
    ("reportedly", "보도에 따르면", "간접"),
    ("ostensibly", "표면상으로는", "겉과 속"),
    ("purportedly", "전해지는 바에 따르면", "미확인"),
    ("to some extent", "어느 정도는", "부분"),
    ("to a large extent", "상당 부분", "강한 부분"),
    ("insofar as", "~하는 한", "격식 한정"),
    ("broadly speaking", "대체로 말해", "일반화"),
    ("strictly speaking", "엄밀히 말해", "정의"),
    ("by and large", "전반적으로", "총평"),
    ("for the most part", "대체로", "예외 허용"),
    ("it's safe to say", "말해도 무방하다", "요약"),
    ("one could argue that", "~라고 볼 수도 있다", "가능 논점"),
    ("I would argue that", "~라고 주장하고 싶다", "의견"),
    ("there is reason to believe", "~라고 믿을 이유가 있다", "근거"),
    ("there is little evidence that", "~라는 증거는 거의 없다", "약화"),
    ("it remains possible that", "~일 가능성도 있다", "대안"),
    ("not necessarily", "반드시 그런 건 아니다", "성급함 차단"),
    ("more importantly", "더 중요한 것은", "우선순위"),
    ("crucially", "결정적으로", "핵심"),
    ("notably", "특히 / 눈에 띄게", "강조"),
    ("in particular", "특히", "구체화"),
    ("by contrast", "이에 반해", "대조"),
    ("conversely", "반대로", "대칭"),
    ("nevertheless", "그럼에도", "양보"),
    ("nonetheless", "그럼에도 불구하고", "양보"),
    ("accordingly", "그에 따라", "결과"),
    ("thereby", "그럼으로써", "격식 결과"),
], "입장·헤징·접속 (사설·분석)")

# ── 9 Media & public discourse ────────────────────────────────────────────────
add("media-discourse", "9. Media – 공론·플랫폼", "C1", [
    ("go viral", "급확산되다", "온라인"),
    ("amplify", "증폭·확산시키다", "메시지"),
    ("echo chamber", "동질 여론 공간", "편향"),
    ("filter bubble", "필터 버블", "맞춤 정보"),
    ("disinformation", "고의적 허위정보", "유포"),
    ("misinformation", "잘못된 정보", "오류"),
    ("fact-check", "팩트체크하다", "진위"),
    ("deepfake", "딥페이크", "조작 영상"),
    ("clickbait", "클릭 유도 제목", "선정"),
    ("paywall", "유료 장벽", "구독"),
    ("op-ed", "기고 칼럼", "신문 장르"),
    ("think piece", "긴 분석·의견 글", "매거진"),
    ("breaking news", "속보", "긴급"),
    ("exclusive", "단독 보도", "특종"),
    ("embargo", "보도 시한 제한", "배포"),
    ("on background", "배경 설명용(출처 제한)", "취재 관행"),
    ("on deep background", "매우 제한된 인용 조건", "취재"),
    ("unnamed sources", "익명 소식통", "보도"),
    ("public broadcaster", "공영 방송", "매체"),
    ("media literacy", "미디어 리터러시", "교육·비평"),
    ("cancel culture", "보이콧·취소 여론", "공론 (가치 판단은 학습자)"),
    ("dog whistle", "특정 층만 알아듣는 암시", "정치 수사"),
    ("talking points", "반복 발언 요지", "캠페인"),
    ("damage control", "이미지 수습", "위기 대응"),
    ("optics", "겉으로 비치는 인상", "정치·PR"),
    ("narrative", "서사·프레임", "여론전"),
    ("frame the issue as", "~로 프레임하다", "의제 설정"),
    ("seize the narrative", "서사의 주도권을 잡다", "공론"),
    ("lose the narrative", "여론전에서 밀리다", "위기"),
    ("mainstream media", "주류 언론", "담론"),
], "미디어·공론 실용 어휘")


def build():
    wb = Workbook()
    font = Font(name="Arial", size=11)
    font_b = Font(name="Arial", size=11, bold=True)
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

    ws = wb.active
    ws.title = "README"
    ws["A1"] = "Practical B2+/C1 media vocab packs (revised)"
    ws["A1"].font = font_title
    for i, line in enumerate([
        "",
        "목표: 영화·드라마·뉴스·신문을 무리 없이 다루는 상급 실용 영어",
        "난이도: 대부분 C1. 쉬운 담화표지(I mean / you know / come on / well / fine 등) 제외.",
        "단위: 2–6단어 청크 (관용·숙어·연어). AWL·시험 난해어 통짜 수입 아님.",
        "",
        "시트: Packs / All_Items / Import(레슨 가져오기 3열) / MVP_Import(코어 6팩)",
        "Assumption: 큐레이션 목록. 특정 출판 리스트 통째 복제 아님. 참고 축=뉴스 연어·구어 상급·사설 논증.",
        "Import는 앱 한 번에 ~300행 제한 → MVP 먼저 또는 분할 import.",
        "작성: 2026-12-11 (Asia/Seoul) — 난이도 상향 개정",
    ], start=2):
        ws[f"A{i}"] = line
        ws[f"A{i}"].font = font
    ws.column_dimensions["A"].width = 100

    items = wb.create_sheet("All_Items")
    headers = ["#", "pack_id", "pack_name", "level", "expression", "meaning_ko", "situation_ko", "source_note"]
    for c, h in enumerate(headers, 1):
        cell = items.cell(1, c, h)
        cell.font = header_font
        cell.fill = header_fill
    for i, (pack_id, pack_name, level, expr, meaning, situation, source) in enumerate(ROWS, 1):
        for c, v in enumerate([i, pack_id, pack_name, level, expr, meaning, situation, source], 1):
            cell = items.cell(i + 1, c, v)
            cell.font = font
            cell.border = thin
            if i % 2 == 0:
                cell.fill = alt_fill
            if c in (5, 6, 7):
                cell.alignment = Alignment(wrap_text=True, vertical="top")
    for i, w in enumerate([6, 18, 34, 8, 40, 34, 28, 36], 1):
        items.column_dimensions[get_column_letter(i)].width = w
    items.auto_filter.ref = f"A1:H{len(ROWS) + 1}"
    items.freeze_panes = "A2"

    packs = wb.create_sheet("Packs", 1)
    for c, h in enumerate(["#", "pack_id", "pack_name", "level_focus", "count", "source_axis", "notes"], 1):
        cell = packs.cell(1, c, h)
        cell.font = header_font
        cell.fill = header_fill
    counts = Counter(r[0] for r in ROWS)
    seen = []
    for row in ROWS:
        if row[0] not in [s[0] for s in seen]:
            seen.append((row[0], row[1], row[2], row[6]))
    notes = {
        "spoken-nuance": "쉬운 filler 제외",
        "spoken-conflict": "갈등·설득",
        "phrasal-upper": "상급 구동사",
        "news-report": "기사 읽기 코어",
        "news-events": "사건·제도",
        "news-opinion": "사설",
        "idioms-weight": "중량 관용",
        "stance-hedge": "분석·헤징",
        "media-discourse": "공론·플랫폼",
    }
    for i, (pid, pname, lf, src) in enumerate(seen, 1):
        r = i + 1
        vals = [i, pid, pname, lf, counts[pid], src, notes.get(pid, "")]
        for c, v in enumerate(vals, 1):
            packs.cell(r, c, v).font = font
            packs.cell(r, c).border = thin
    total_row = len(seen) + 2
    packs.cell(total_row, 3, "TOTAL").font = font_b
    packs.cell(total_row, 5, f"=SUM(E2:E{len(seen)+1})").font = font_b
    packs.cell(total_row, 3).fill = note_fill
    packs.cell(total_row, 5).fill = note_fill
    packs.cell(total_row + 2, 1, "Assumption: count = All_Items rows per pack_id. TOTAL uses SUM.").font = Font(name="Arial", size=10, italic=True)
    for i, w in enumerate([4, 18, 36, 10, 8, 40, 18], 1):
        packs.column_dimensions[get_column_letter(i)].width = w
    packs.freeze_panes = "A2"

    for sheet_name, pack_filter in [("Import", None), ("MVP_Import", {"spoken-nuance", "phrasal-upper", "news-report", "news-events", "idioms-weight", "stance-hedge"})]:
        sh = wb.create_sheet(sheet_name)
        for c, h in enumerate(["Expression", "Meaning", "Situation"], 1):
            sh.cell(1, c, h).font = header_font
            sh.cell(1, c).fill = header_fill
        n = 0
        for row in ROWS:
            if pack_filter and row[0] not in pack_filter:
                continue
            n += 1
            sh.cell(n + 1, 1, row[3]).font = font
            sh.cell(n + 1, 2, row[4]).font = font
            sh.cell(n + 1, 3, row[5]).font = font
            for c in range(1, 4):
                sh.cell(n + 1, c).border = thin
        for i, w in enumerate([40, 36, 32], 1):
            sh.column_dimensions[get_column_letter(i)].width = w
        sh.freeze_panes = "A2"
        sh.auto_filter.ref = f"A1:C{n + 1}"

    wb.save(OUT)
    print(f"Wrote {OUT}")
    print(f"Total: {len(ROWS)}")
    print(dict(Counter(r[0] for r in ROWS)))
    print("levels", dict(Counter(r[2] for r in ROWS)))


if __name__ == "__main__":
    build()
