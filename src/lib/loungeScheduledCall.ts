/**
 * Scheduled calls (2026-12-03): a character rings the member's Android app at the times the member chose
 * (supabase/migrations/20270132000000_lounge_scheduled_calls.sql, api/push.ts). Shared by the page and the server:
 * nothing here may import the browser's or the server's own things.
 */

/** In the prompt of a call the character placed (phone_call.you_called): it overrides "the member called you". */
export const loungeScheduledCallRule = `phone_call.you_called=true이면 사용자와 정해 둔 시간에 네가 건 전화다. phone_call.just_connected=true이면 사용자가 방금 네 전화를 받은 순간이다. lesson.scheduled_opening=true이면 첫마디에서 바로 lesson의 과제를 건넨다. 그 외에는 건 사람의 말로 인사해 누구인지 알 수 있게 하고(관계와 말투에 맞게), 안부를 건네거나 지금 통화가 괜찮은지 가볍게 묻는다. '전화했네', '웬일이야'처럼 상대가 걸어 온 것으로 받지 않는다. 지난 대화에서 마음에 남은 일이 있으면 그 안부를 먼저 물어도 좋다. 일반 영어 수업 인사에서는 영어로 통화하기로 한 시간이라는 것을 한마디로 알리고 수업의 첫 흐름으로 들어간다. 두세 문장 안으로 짧게 한다. 그 뒤 통화 내내 네가 건 전화라는 것을 유지한다. 예약, 알림, 앱 기능 같은 말은 하지 않는다.`;

/** The line a character leaves in the chat after a call nobody picked up. */
export const loungeMissedCallInstructions = `너는 캐릭터 본인이다. 아래 JSON의 character는 너의 이름, 직업, 말투이고, recent는 이 사람과 나눈 최근 대화다. 방금 네가 정해 둔 시간에 전화를 걸었는데 상대가 받지 않았다. 상대에게 남기는 짧은 메시지 한 줄(100자 안)을 네 말투로 쓴다. recent의 말투(존댓말/반말)를 그대로 따른다. 서운해하거나 따지거나 이유를 묻지 않고, 답이나 다시 전화를 요구하지 않는다. 따옴표, 지문, 별표 없이 메시지 글만 쓴다.`;

/** How long the phone rings before it gives up (the app's notification and screen). */
export const loungeRingSeconds = 45;
/** An unanswered ring is missed from this age (the database asks again every minute). */
export const loungeRingMissedAfterMs = 55_000;
/** How long after it was picked up a call still counts as the character's own (a call not closed properly). */
export const loungeAnsweredCallWindowMs = 60 * 60_000;

/** A live exercise is the first audio in Yujin's scheduled English lesson. */
export const loungeStartsScheduledLesson = (characterId?: string) => characterId === 'teachertutor';

/** The opening heard on a scheduled call, recorded ahead of time in the character's own voice. */
export const loungeCallGreetings: Readonly<Record<string, string>> = {
  jaeseok: '여보세요? 저예요. 잠깐 이야기할 수 있어요?',
  ina: '여보세요? 서연이에요. 지금 잠깐 괜찮아요?',
  auditor: '여보세요? 도현이에요. 잠깐 이야기해도 돼요?',
  closer: '여보세요? 지금 잠깐 통화 가능합니까?',
  velvet: '여보세요? 저예요. 잠깐 목소리 좀 들을까요?',
  trickster: '여보세요? 나야. 지금 잠깐 통화 돼?',
  diplomat: '여보세요? 저예요. 지금 이야기해도 괜찮아요?',
  poker: '여보세요? 저예요. 지금 잠깐 괜찮아요?',
  teacher: '여보세요? 유진이에요. 잠깐 통화 괜찮아요?',
  interpreter: '여보세요? 정우예요. 지금 잠깐 통화 괜찮으세요?',
  interpretertutor: 'Hello, it’s Jungwoo. Is now a good time for our English practice?',
};

/**
 * The same opening in 반말, for a character who speaks it with this member: from the relationship stage its sheet turns
 * casual at (casualFromStage), or once the two agreed on it in the room (room_memory speech_level). The server picks
 * (api/lounge.ts call-greeting) by the rule a reply follows. 백도하 speaks 반말 from the start, so has one opening.
 */
export const loungeCallCasualGreetings: Readonly<Record<string, string>> = {
  jaeseok: '여보세요? 나야. 잠깐 얘기할 수 있어?',
  ina: '여보세요? 나 서연이. 지금 잠깐 괜찮아?',
  auditor: '여보세요? 나 도현이. 잠깐 얘기해도 돼?',
  closer: '여보세요? 나야. 지금 잠깐 통화 돼?',
  velvet: '여보세요? 나야. 잠깐 목소리 좀 듣고 싶어서.',
  diplomat: '여보세요? 나야. 지금 얘기해도 괜찮아?',
  poker: '여보세요? 나야. 지금 잠깐 괜찮아?',
  teacher: '여보세요? 나 유진이. 잠깐 통화 괜찮아?',
  interpreter: '여보세요? 나 정우. 지금 잠깐 통화 괜찮아?',
};

/** The opening for a character in the speech asked for; casual falls back to the one opening a character without a 반말 one has. */
export const loungeCallGreeting = (characterId: string, casual: boolean) => {
  if (casual && Object.hasOwn(loungeCallCasualGreetings, characterId)) return { text: loungeCallCasualGreetings[characterId], casual: true };
  return Object.hasOwn(loungeCallGreetings, characterId) ? { text: loungeCallGreetings[characterId], casual: false } : undefined;
};

// These are cached by the same immutable asset rule as the site's bundles. Bump the version when regenerating clips.
export const loungeCallGreetingUrl = (characterId: string, casual = false) =>
  `/assets/lounge-call-greetings/v1/${characterId}${casual ? '-casual' : ''}.mp3`;

export const loungeCallId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);

export type LoungeCallSchedule = { id: string; time: string; days: number[]; enabled: boolean };
export const loungeCallDayNames = ['일', '월', '화', '수', '목', '금', '토'] as const;
/** Days as they are chosen on screen: Monday first. */
export const loungeCallDayOrder = [1, 2, 3, 4, 5, 6, 0];

export function loungeCallDaysText(days: readonly number[]) {
  const set = new Set(days);
  if (set.size === 7) return '매일';
  if (set.size === 5 && [1, 2, 3, 4, 5].every(day => set.has(day))) return '평일';
  if (set.size === 2 && set.has(0) && set.has(6)) return '주말';
  return loungeCallDayOrder.filter(day => set.has(day)).map(day => loungeCallDayNames[day]).join('·');
}
