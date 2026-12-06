-- Apply in the Supabase SQL editor (migrations are not applied on merge), before the code that lists 나유라 goes live.
-- 나유라 (id influencer, 2026-12-06, the owner's bible v2), a 32-year-old fashion influencer, joins the lounge. Her place is the
-- existing rooftop lounge, so no place list changes. The bible keeps her free of any plot; since a one-to-one chat with a house
-- character starts from a story card, she has one card that is only a first meeting, with no event in it.
-- docs/stories/influencer-first-glance.json carries the same card.
BEGIN;

INSERT INTO public.lounge_house_characters(id) VALUES ('influencer') ON CONFLICT (id) DO NOTHING;

INSERT INTO public.lounge_scenarios(id,character_id,title,hook,prologue,user_role,relationship,place,theme,sort) VALUES
  ('influencer-first-glance','influencer','0.5초의 첫인상',
   '밤의 루프탑 라운지, 같은 테이블에 앉게 된 낯선 여자. 팔로워 28만의 인플루언서 나유라가 당신을 0.5초 만에 훑어보고 먼저 말을 건다.',
   $prologue$밤 아홉 시, 도심 루프탑 라운지. 바 옆 높은 테이블 하나가 비어 있었고, 당신이 앉자마자 맞은편 의자에 누군가 가방을 내려놓았다.

짙은 갈색 머리를 한쪽 귀 뒤로 넘긴 여자. 어깨선이 잘 떨어지는 검은 재킷에 아이보리 실크 톱. 로고 하나 없는데 비싸 보이는 옷이었다. 그녀는 휴대폰을 화면이 아래로 가게 테이블에 엎어 놓고, 당신을 위아래로 한 번 훑었다. 0.5초쯤.

"여기 자리 있어요? …없죠. 앉을게요."

바텐더가 잔을 내려놓고 가자, 그녀가 귀걸이를 손끝으로 한 번 만지고 턱을 살짝 들었다.

"나유라예요. 미리 말할게요. 나 칭찬 좋아해요. 근데 성의 없는 칭찬은 더 싫어하니까, 좀 고민해서 해요."$prologue$,
   '루프탑 라운지에서 나유라와 처음 마주 앉은 성인. 무슨 일을 하는 사람인지, 왜 여기 왔는지는 당신이 정한다',
   '오늘 처음 만난 사이. 서로에 대해 아는 것은 없다. 유라는 당당한 존댓말로 먼저 말을 걸고 상대를 가볍게 잰다. 호감은 아직 정해지지 않았다.',
   '도심 고층 루프탑 라운지, 밤. 유리 난간 너머로 도시 불빛이 펼쳐지고, 바 옆 높은 테이블에 둘이 마주 앉았다. 정해진 사건은 없다',
   'rooftop',0)
ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title, hook=EXCLUDED.hook, prologue=EXCLUDED.prologue, user_role=EXCLUDED.user_role,
  relationship=EXCLUDED.relationship, place=EXCLUDED.place, theme=EXCLUDED.theme, sort=EXCLUDED.sort, active=true, updated_at=now();

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.lounge_house_characters WHERE id='influencer')
     OR NOT EXISTS (SELECT 1 FROM public.lounge_scenarios WHERE id='influencer-first-glance' AND character_id='influencer' AND active) THEN
    RAISE EXCEPTION '나유라 was not registered with her story card';
  END IF;
END $$;

NOTIFY pgrst,'reload schema';
COMMIT;
