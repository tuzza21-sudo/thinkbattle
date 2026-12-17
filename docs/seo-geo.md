# 검색(SEO)·AI 답변(GEO) 최적화 (2026-11-14)

서비스의 중심은 **전화 걸어 주는 캐릭터**(정해 둔 시간에 캐릭터가 먼저 전화를 걸어 오고 목소리로 대화한다)다. 그 위에 영어 다듬기·글쓰기·협상·면접 같은 실전 연습을 둔다.

목표 검색어: **AI 전화, AI 통화, 전화 걸어 주는 AI, AI 영어 회화, 내 영어 다듬기, AI 글쓰기 연습, AI 협상 연습, AI 면접 연습, AI 컴패니언, 음성 컴패니언, 음성 채팅, 캐릭터 채팅**. 네이버·구글과 ChatGPT·Claude·Perplexity 같은 AI 검색이 사석을 읽고 인용하게 한다.

## 어떻게 동작하나

사석은 React 단일 페이지 앱이라 스크립트를 실행하지 않는 크롤러(대부분의 AI 크롤러, 네이버 일부 수집)는 빈 화면만 본다. 그래서 빌드할 때 공개 주소마다 **본문이 들어 있는 정적 HTML**을 만든다.

- 글의 원본: `src/lib/seoContent.ts` (키워드 안내 8쪽, 서비스 소개·이용 가이드, 홈 FAQ, 캐릭터 소개). 요금·통화 시간·사진 수는 `loungePlans.ts`에서 읽는다.
- 대문 문구의 원본: `src/lib/seoPositioning.ts`(`callPositioning`). 홈 제목, 소개·가이드 첫 문장, 베타 모집 창, JSON-LD 설명, llms.txt가 모두 이 한 곳의 문장을 쓴다. 예약 전화의 현재 범위(안드로이드 앱 베타에서만 벨이 울리고, 웹에서는 예약만 된다)가 바뀌면 여기서 고친다.
- 서비스 소개·이용 가이드의 카드와 목록은 `loungeGuideContent.ts`, `loungeIntroContent.ts`에 일반 데이터로 있고, 화면(`LoungeGuide`, `LoungeIntroduction`)과 정적 HTML이 같은 데이터를 읽는다.
- 헤드 태그와 구조화 데이터(JSON-LD): `src/lib/seo.ts`. 브라우저에서는 `applySeo`가, 빌드에서는 `scripts/seo-build.mjs`가 같은 함수를 쓴다.
- 빌드: `npm run build` 끝에 `scripts/prerender-seo.mjs`가 `dist/`에 아래를 쓴다.
  - `dist/<주소>/index.html` 26쪽: 홈, 키워드 안내 8쪽(`/ai-call`, `/english-practice`, `/writing-practice`, `/negotiation-practice`, `/interview-practice`, `/ai-companion`, `/voice-chat`, `/character-chat`), `/lounge/about`, `/lounge/guide`, 캐릭터 10쪽 등. 색인 제외인 약관·개인정보·계정삭제·`/lounge/pricing`(요금제(안))도 같은 방식으로 만든다. 루트 `dist/index.html`도 홈 내용.
  - `sitemap.xml` (캐릭터 사진 포함, `lastmod`는 쪽마다 그 글과 원본 파일의 마지막 커밋 날짜. git 기록이 없으면 빌드한 날. `scripts/seo-lastmod.mjs`), `llms.txt`, `llms-full.txt`
- `/lounge/about`, `/lounge/guide`는 색인한다. 서버 HTML과 스크립트가 바꾼 뒤의 헤드(제목·설명·canonical·robots)가 같아야 한다(둘 다 `seoFor()`에서 나오므로 같다). `/lounge/pricing`은 `noindex, follow`로 정적 본문만 둔다. 그 밖의 `/lounge/*` 로그인 화면은 계속 색인하지 않는다.
- 사람이 볼 때: 정적 본문은 `.js #seo-static{display:none}`으로 숨겨지고 앱이 그 자리에 뜬다. 키워드 4쪽은 앱 안에서도 `SeoGuidePage`가 같은 글을 보여 준다(`/ai-call` 등 라우트).
- `public/sitemap.xml`은 없앴다(빌드가 만든다). 새 캐릭터를 추가하면 sitemap, llms, 정적 페이지에 자동으로 들어간다(`loungeCharacters` 기준).

## 글을 고칠 때

- 키워드 쪽 문구는 `seoContent.ts`의 `seoGuides`(순서는 `guideOrder`)만 고친다. 설명은 110자 이하, 제목은 쪽마다 달라야 한다(테스트가 확인).
- 사실이 바뀌면(요금, 통화 시간, 기능) 함께 고친다. 요금·통화 분·사진 수는 코드에서 읽어 오므로 따로 고칠 필요 없다.
- 캐릭터는 항상 "AI로 만든 가상의 인물"로 쓴다. 구조화 데이터에서도 `Person`으로 표시하지 않는다(테스트가 확인).
- 성인 모드 관련 표현은 검색용 글에 쓰지 않는다. 서비스는 만 18세 이상이라고만 밝힌다. 정적 캐릭터 글에서는 "로맨스·플러팅·유혹·관능·성인 유저" 같은 문장을 `seoCharacterPage`가 걸러 낸다(테스트가 확인). 앱 화면의 성인 모드 조건과 만 18세 안내는 지우지 않는다.
- 연습 캐릭터(영어·글쓰기·협상·면접 등 `loungePrograms`)의 정적 글은 그 분야 연습 중심으로 쓴다. 로맨스 컴패니언 문구가 첫 줄에 오면 안 된다.
- FAQPage 구조화 데이터와 정적 FAQ는 화면에 보이는 FAQ와 같아야 한다. 보이는 FAQ가 없는 쪽(캐릭터, 서비스 소개, 이용 가이드)에는 FAQPage를 넣지 않는다. 홈 FAQ는 `LoungeSpaces`가 `seoHomeFaq`를 그대로 보여 준다. 화면과 정적 HTML 모두 홈의 맨 아래(푸터 바로 위)에 질문마다 `<details>`/`<summary>`로 접어 두고(처음엔 모두 닫힘), 답은 클릭해서 불러오지 않고 HTML에 이미 들어 있다. 테스트가 순서·닫힘 상태·JSON-LD와의 일치를 확인한다.
- 쓰지 않는 약속: 모든 이용자에게 매일 전화가 간다고 쓰지 않는다. 예약 전화는 지금 안드로이드 앱에서만 벨이 울리고 베타테스터·슈퍼 관리자에게만 열려 있다. 웹에서는 예약만 되고 울리지 않는다.

## 직접 해야 하는 등록 (코드로는 안 됨)

1. **네이버 서치어드바이저** (searchadvisor.naver.com): 사이트 등록 → 소유 확인(HTML 태그 방식이면 `<meta name="naver-site-verification" content="...">`를 알려 주면 `index.html`에 넣는다) → 사이트맵 제출 `https://saseok.kr/sitemap.xml` → 웹페이지 수집 요청으로 `/lounge`, `/ai-call`, `/ai-companion`, `/voice-chat`, `/character-chat` 요청.
2. **구글 서치 콘솔** (search.google.com/search-console): 도메인 또는 URL 접두어 등록 → 사이트맵 제출 → URL 검사에서 색인 생성 요청. HTML 태그 방식이면 `google-site-verification` 메타를 같은 방식으로 넣는다.
3. (선택) 다음(카카오) 웹마스터도구, 빙 웹마스터 도구에 같은 사이트맵을 제출한다.
4. 배포 뒤 확인: `https://saseok.kr/ai-call`을 "소스 보기"로 열어 `<h1>`과 본문이 보이는지, `https://saseok.kr/llms.txt`와 `/sitemap.xml`이 열리는지.

## 한계와 다음 할 일

- 검색 순위는 코드로 정해지지 않는다. 색인에는 며칠~몇 주가 걸린다.
- 콘텐츠가 얇으면 순위가 안 오른다. 키워드 쪽에 실제 대화 예시, 사용 후기(실제 것만), 사용법 스크린샷을 더하는 것이 다음 단계다. 후기·평점 구조화 데이터는 실제 데이터가 있을 때만 넣는다.
- 앱 안의 로그인 화면(대화방, 설정)은 색인되지 않는다. `robots.txt`와 `X-Robots-Tag`로 막혀 있다.
- Vercel에서 `/ai-call`(슬래시 없음)이 `ai-call/index.html`로 열리는지는 배포 후 확인한다.

## 도메인 이전 (thinkfit.kr → saseok.kr, 2026-11-17)

- `vercel.json`의 `redirects`가 `thinkfit.kr`과 `www.thinkfit.kr`의 모든 요청(API 포함)을 같은 경로의 `https://saseok.kr/…`로 영구(308) 이동시킨다. 쿼리도 그대로 따라간다. saseok.kr에는 적용되지 않는다.
- 최소 1년은 지우지 않는다. 검색 엔진이 옛 주소를 새 주소로 바꾸는 데 몇 주 걸린다.
- 빙·구글에는 사이트 이동 신고가 따로 필요하다(Bing Site Move, 구글 주소 변경). 소유확인은 DNS(TXT) 방식으로 해야 한다. thinkfit.kr이 넘어가면 파일·메타 방식은 확인되지 않는다.
- 코드에는 옛 도메인 문구가 남아 있지 않다(토론 리포트 공유 이미지도 saseok.kr로 바꿨다). 테스트가 확인한다.
