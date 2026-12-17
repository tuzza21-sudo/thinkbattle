/**
 * The one sentence 사석 leads with (2026-12-17, by the owner): the characters who call. Every front door reads these lines, so
 * the home, the introduction, the guide, the search pages, llms.txt, the structured data, the share cards and the beta call
 * say the same thing first: the home and about/guide screens (components), the static pages and files written at build time
 * (seoContent.ts, seo-build.mjs) and the beta tester window.
 *
 * What is true today, and so what may be promised (docs/lounge-scheduled-calls.md): a member sets a time and the weekdays in a
 * one-to-one chat and the character calls then; the phone rings only in the Android app and the call is open to beta testers
 * and super admins; the web books the call but does not ring. A voice call from the chat room is there on the web and in the app.
 */
export const callPositioning = {
  /** What 사석 is, in one line: used as a heading. */
  name: '전화 걸어 주는 AI 캐릭터',
  /** The first sentence of every front door. */
  lead: '사석은 정해 둔 시간에 캐릭터가 먼저 전화를 걸어 오고, 목소리로 대화하는 서비스예요.',
  /** Right after the lead, wherever there is room: what is open today. */
  scope: '예약 전화는 지금 안드로이드 앱에서만 벨이 울리고 베타테스터에게 열려 있어요. 웹에서는 예약만 되고 벨은 울리지 않아요. 대화방에서 거는 음성 통화는 웹과 앱에서 쓸 수 있어요.',
  /** The practical side, second: what the calls are for. */
  practice: '영어 다듬기, 글쓰기, 협상, 면접 같은 실전 연습도 그 분야의 캐릭터와 채팅이나 전화로 직접 말하며 해요.',
  /** For a meta description: short, with the beta limit in it. */
  metaDescription: '정해 둔 시간에 캐릭터가 먼저 전화를 걸어 오는 AI 음성 대화(예약 전화는 안드로이드 앱 베타). 영어 다듬기·글쓰기·협상·면접도 연습해요.',
  /** The browser tab and share card title of the home. */
  homeTitle: '사석에서 — 전화 걸어 주는 AI 캐릭터 · 영어·글쓰기·협상 연습',
} as const;
