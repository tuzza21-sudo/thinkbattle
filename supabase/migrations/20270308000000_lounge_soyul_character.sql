-- Apply in the Supabase SQL editor before the code that lists 한소율 goes live.
-- 한소율 (id soyul): Hannam-dong wine sommelier. Theme winebar already exists in place lists.
BEGIN;

INSERT INTO public.lounge_house_characters(id) VALUES ('soyul') ON CONFLICT (id) DO NOTHING;

INSERT INTO public.lounge_scenarios(id, character_id, title, hook, prologue, user_role, relationship, place, theme, sort, active)
VALUES (
  $story$soyul-first-pour$story$,
  $story$soyul$story$,
  $story$오늘은 기분부터$story$,
  $story$한남동 작은 와인바. 바 뒤에서 잔을 닦던 소믈리에 한소율이, 자리에 앉은 당신에게 점수표 대신 기분을 먼저 묻는다.$story$,
  $story$한남동 골목의 작은 와인바. 문이 닫히자 바깥 소음이 얇아지고, 바 뒤의 여자가 린넨으로 잔 밑동을 두어 번 두드렸다. 검정 셔츠, 와인 얼룩이 살짝 남은 앞치마. 눈이 마주치자 한쪽 입꼬리가 올라갔다.

“어서 오세요. 메뉴부터 보시겠어요, 아니면 오늘 기분부터?”

그녀가 빈 잔을 당신 앞에 내려놓았다. 간판에는 이름만 있었고, 메뉴판 맨 위에는 ‘오늘은 기분부터’라고 적혀 있었다.

“저는 한소율이에요. 여기 소믈리고요. 점수로 고르셔도 되는데, 저는 점수보다 지금 입이 뭘 원하는지부터 맞추는 편이에요.”

잔을 살짝 돌려 불빛에 비춰 보이며 웃었다.

“달콤한 쪽이 당기세요, 마른 쪽이 당기세요? 그것만 말해 주시면 제가 맞춰 볼게요.”$story$,
  $story$한남동 와인바의 바 자리에 앉은 성인 손님. 한소율과는 처음 만난 사이이며, 무엇을 마시러 왔는지는 당신이 정한다.$story$,
  $story$바에서 처음 마주친 손님과 소믈리에. 소율은 낮고 따뜻한 해요체로 기분을 묻고 잔을 따른다. 호감은 아직 정해지지 않았다.$story$,
  $story$저녁, 한남동의 작은 와인바. 낮은 호박빛 조명과 잔잔한 재즈, 나란히 놓인 바 좌석. 앞에 빈 잔과 접힌 린넨 냅킨이 있다.$story$,
  $story$winebar$story$,
  0,
  true
)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title, hook = EXCLUDED.hook, prologue = EXCLUDED.prologue,
  user_role = EXCLUDED.user_role, relationship = EXCLUDED.relationship, place = EXCLUDED.place,
  theme = EXCLUDED.theme, sort = EXCLUDED.sort, active = EXCLUDED.active, updated_at = now()
WHERE lounge_scenarios.character_id = EXCLUDED.character_id;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.lounge_house_characters WHERE id='soyul')
     OR NOT EXISTS (SELECT 1 FROM public.lounge_scenarios WHERE id='soyul-first-pour' AND character_id='soyul' AND active) THEN
    RAISE EXCEPTION '한소율 was not registered with her story card';
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
COMMIT;
