# 예약 전화 (2026-12-03)

정한 시간에 캐릭터가 안드로이드 앱으로 전화를 건다. 지금은 **베타테스터와 슈퍼 관리자**만 쓴다.

## 흐름
1. 1:1 대화방 › 대화 설정 › **예약 전화**에서 시간(한국 시간)과 요일을 정한다. "지금 전화 걸어 보기"로 바로 울려 볼 수 있다.
2. Supabase `pg_cron`이 1분마다 `lounge_calls_tick()`을 돌려, 때가 된 예약마다 벨(`lounge_call_rings`)을 만들고 `POST /api/push?action=ring`을 부른다.
3. 서버가 데이터 전용 푸시를 보내고, 앱의 `SaseokMessagingService`가 벨소리와 받기/거절 화면을 띄운다(45초).
4. **받기:** 앱이 `/lounge/{방}?ring={벨}`을 연다. 서버에서 수락과 음성 모드(`voice_on`)·LiveKit 연결을 처리한다. **영어 수업(teachertutor / interpretertutor)** 은 전화 전용 화면 대신 일반 채팅+레슨 카드 UI를 쓰되 음성은 그대로 연결된다. 그 밖의 캐릭터는 통화 화면과 준비된 인사를 쓴다. 준비된 목소리를 쓸 수 없는 경우 캐릭터가 먼저 건 전화로 기존 음성 응답을 만든다(`phone_call.you_called`).
5. **거절:** 벨만 거절로 남는다. **안 받음:** 55초 뒤 다음 tick에서 부재중이 되고, 채팅에 한 줄과 "부재중 전화" 알림이 간다.

## 정해진 것
- 예약 개수와 하루 횟수 제한 없음(시험 중). **추후 1회 10분 제한 예정**(아직 구현하지 않음).
- 통화 시간은 이번 달 통화 시간에서 빠진다. 평소 무료인 영어 수업 통화도 예약 전화는 센다.
- 대상: 내장 캐릭터와 영어 튜터. 실전 훈련, 클래스, 여행 동행, 이용자가 만든 캐릭터는 아직 아니다.
- 웹에서는 예약만 되고 벨은 안드로이드 앱에서만 울린다. 이미 통화 중이면 울리지 않는다.

## 켜는 방법
1. Supabase에서 `20270132000000_lounge_scheduled_calls.sql`을 적용한다(`pg_cron`, `pg_net` 사용). 통화 즉시 연결에는 `20270134000000_lounge_call_connect.sql`도 웹 배포 전에 적용한다.
2. 예약 전화 알림을 지원하는 앱 파일(APK/AAB)을 설치한다. 해당 버전이 설치된 기기에는 통화 화면과 첫 인사 개선이 웹 배포로 반영된다.
3. 앱에서 알림을 켠다. 안드로이드 14 이상에서 전체 화면 알림이 꺼져 있으면 예약 화면의 "설정 열기"로 켠다.

## 알아둘 것
- 앱을 강제 종료했거나 절전 설정이 앱을 재우면 늦거나 오지 않는다.
- 플레이 스토어에 올릴 때 `USE_FULL_SCREEN_INTENT` 선언이 필요하다. 통화·알람 앱으로 인정되지 않으면 이용자가 직접 켜야 한다.
- 확인: `select status, count(*) from lounge_call_rings group by 1`, `select * from cron.job_run_details order by start_time desc limit 5`.
- 앱 수신 이벤트부터 첫 음성이 재생되기까지 걸린 시간은 브라우저 로그의 `incomingCallFirstAudioMs`로 확인한다.
- 준비된 인사는 존댓말·반말 두 가지다(`loungeCallCasualGreetings`, 백도하는 처음부터 반말이라 하나). 서버가 답장과 같은 규칙으로 고른다: 이 방에서 합의한 말투(존댓말/반말)가 먼저, 없으면 관계 단계의 기본 말투(`casualFromStage`). 말투를 읽지 못하면 준비된 인사 대신 실시간 인사로 연결한다.
- 인사 녹음: `node --env-file=.env.local scripts/generate-lounge-call-greetings.mjs [jaeseok | jaeseok:casual | jaeseok:polite …]`. 문구를 바꿔 다시 녹음하면 경로의 `v1`을 올린다.
