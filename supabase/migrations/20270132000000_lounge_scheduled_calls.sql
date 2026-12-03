-- Apply in the Supabase SQL editor (migrations are not applied on merge).
-- (2026-12-03) Scheduled calls: a character rings the member's Android app at the times the member chose.
--
-- The member's schedules are in lounge_call_schedules; each ring is a row of lounge_call_rings. pg_cron runs
-- lounge_calls_tick() every minute: it makes a ring for each schedule that is due (Korean time) and asks the server
-- (api/push.ts?action=ring) to send it. No secret is shared with the server: the ring's id is random, and the server
-- only acts on a ring that exists and is waiting, so a request without one does nothing.
--
-- Who may use it for now: beta testers and the super admin (lounge_scheduled_calls_allowed). No limit on how many.
BEGIN;

CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- A phone whose app can show an incoming call (an older build would receive the message and show nothing).
ALTER TABLE public.lounge_push_tokens ADD COLUMN IF NOT EXISTS calls boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.lounge_call_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id text NOT NULL,
  call_time time NOT NULL,                       -- Korean time
  days smallint[] NOT NULL,                      -- 0 = Sunday … 6 = Saturday
  enabled boolean NOT NULL DEFAULT true,
  last_rung_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lounge_call_schedules_user_idx ON public.lounge_call_schedules (user_id, character_id);

CREATE TABLE IF NOT EXISTS public.lounge_call_rings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id text NOT NULL,
  room_id text NOT NULL,
  schedule_id uuid REFERENCES public.lounge_call_schedules(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'due' CHECK (status IN ('due','ringing','answered','declined','missed','ended','failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  answered_at timestamptz
);
CREATE INDEX IF NOT EXISTS lounge_call_rings_room_idx ON public.lounge_call_rings (room_id, status, answered_at DESC);
CREATE INDEX IF NOT EXISTS lounge_call_rings_open_idx ON public.lounge_call_rings (status, created_at) WHERE status IN ('due','ringing');

ALTER TABLE public.lounge_call_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lounge_call_rings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.lounge_call_schedules, public.lounge_call_rings FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.lounge_call_schedules, public.lounge_call_rings TO service_role;

CREATE OR REPLACE FUNCTION public.lounge_scheduled_calls_allowed(p_user uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT public.lounge_call_exempt(p_user)
    OR EXISTS (SELECT 1 FROM public.lounge_beta_testers t WHERE t.user_id = p_user)
$$;

-- The member's schedules with one character, and whether they may use scheduled calls at all.
CREATE OR REPLACE FUNCTION public.get_lounge_calls(p_character text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION '로그인이 필요합니다.'; END IF;
  RETURN jsonb_build_object(
    'allowed', public.lounge_scheduled_calls_allowed(auth.uid()),
    'items', coalesce((SELECT jsonb_agg(jsonb_build_object('id', id, 'time', to_char(call_time, 'HH24:MI'), 'days', days, 'enabled', enabled) ORDER BY call_time, created_at)
      FROM public.lounge_call_schedules WHERE user_id = auth.uid() AND character_id = p_character), '[]'::jsonb));
END $$;

CREATE OR REPLACE FUNCTION public.save_lounge_call(p_id uuid, p_character text, p_time text, p_days smallint[], p_enabled boolean DEFAULT true) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE saved uuid; picked smallint[];
BEGIN
  IF auth.uid() IS NULL OR NOT public.lounge_scheduled_calls_allowed(auth.uid()) THEN RAISE EXCEPTION '예약 전화를 아직 쓸 수 없어요.'; END IF;
  IF p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' THEN RAISE EXCEPTION '시간을 다시 골라 주세요.'; END IF;
  SELECT array_agg(DISTINCT d ORDER BY d) INTO picked FROM unnest(p_days) d WHERE d BETWEEN 0 AND 6;
  IF picked IS NULL THEN RAISE EXCEPTION '요일을 하나 이상 골라 주세요.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.voice_lounge_rooms WHERE host_id = auth.uid() AND host_persona = p_character AND companion_chat) THEN
    RAISE EXCEPTION '대화를 시작한 캐릭터에게만 예약할 수 있어요.'; END IF;
  IF p_id IS NULL THEN
    INSERT INTO public.lounge_call_schedules (user_id, character_id, call_time, days, enabled)
    VALUES (auth.uid(), p_character, p_time::time, picked, coalesce(p_enabled, true)) RETURNING id INTO saved;
  ELSE
    UPDATE public.lounge_call_schedules SET call_time = p_time::time, days = picked, enabled = coalesce(p_enabled, true), updated_at = now()
    WHERE id = p_id AND user_id = auth.uid() RETURNING id INTO saved;
    IF saved IS NULL THEN RAISE EXCEPTION '지워진 예약이에요.'; END IF;
  END IF;
  RETURN saved;
END $$;

CREATE OR REPLACE FUNCTION public.delete_lounge_call(p_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION '로그인이 필요합니다.'; END IF;
  DELETE FROM public.lounge_call_schedules WHERE id = p_id AND user_id = auth.uid();
END $$;

-- The app says this phone can show an incoming call.
CREATE OR REPLACE FUNCTION public.mark_push_token_calls(p_token text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION '로그인이 필요합니다.'; END IF;
  UPDATE public.lounge_push_tokens SET calls = true, updated_at = now() WHERE token = p_token AND user_id = auth.uid();
  RETURN FOUND;
END $$;

-- Asks the server to act on a ring (send it, or close it as missed).
CREATE OR REPLACE FUNCTION public.lounge_call_post(p_ring uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  PERFORM net.http_post(url := 'https://saseok.kr/api/push?action=ring', body := jsonb_build_object('ring', p_ring), timeout_milliseconds := 30000);
END $$;

-- One ring to a member from a character they talk with; none while another ring of theirs is still open.
CREATE OR REPLACE FUNCTION public.lounge_call_start(p_user uuid, p_character text, p_schedule uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE room text; ring uuid;
BEGIN
  SELECT id INTO room FROM public.voice_lounge_rooms WHERE host_id = p_user AND host_persona = p_character AND companion_chat LIMIT 1;
  IF room IS NULL THEN RETURN NULL; END IF;
  IF EXISTS (SELECT 1 FROM public.lounge_call_rings WHERE user_id = p_user AND status IN ('due','ringing') AND created_at > now() - interval '90 seconds') THEN RETURN NULL; END IF;
  INSERT INTO public.lounge_call_rings (user_id, character_id, room_id, schedule_id) VALUES (p_user, p_character, room, p_schedule) RETURNING id INTO ring;
  PERFORM public.lounge_call_post(ring);
  RETURN ring;
END $$;

-- 지금 전화 걸어 보기: rings the member's own phone at once.
CREATE OR REPLACE FUNCTION public.test_lounge_call(p_character text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE ring uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.lounge_scheduled_calls_allowed(auth.uid()) THEN RAISE EXCEPTION '예약 전화를 아직 쓸 수 없어요.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.lounge_push_tokens WHERE user_id = auth.uid() AND calls) THEN
    RAISE EXCEPTION '전화를 받을 휴대폰이 없어요. 안드로이드 앱에서 알림을 켜 주세요.'; END IF;
  ring := public.lounge_call_start(auth.uid(), p_character, NULL);
  IF ring IS NULL THEN RAISE EXCEPTION '방금 건 전화가 있어요. 1~2분 뒤 다시 눌러 주세요.'; END IF;
  RETURN ring;
END $$;

-- The member picked up: the room's earlier calls are over, and this one is the character's own call.
CREATE OR REPLACE FUNCTION public.answer_lounge_call(p_ring uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE room text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION '로그인이 필요합니다.'; END IF;
  UPDATE public.lounge_call_rings SET status = 'answered', answered_at = now()
  WHERE id = p_ring AND user_id = auth.uid() AND (status = 'ringing' OR (status = 'missed' AND sent_at > now() - interval '3 minutes'))
  RETURNING room_id INTO room;
  IF room IS NOT NULL THEN
    UPDATE public.lounge_call_rings SET status = 'ended' WHERE room_id = room AND status = 'answered' AND id <> p_ring;
  END IF;
  RETURN room;
END $$;

-- The call is over (or the member is placing one of their own): the character no longer counts as the one who called.
CREATE OR REPLACE FUNCTION public.end_lounge_call(p_room text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION '로그인이 필요합니다.'; END IF;
  UPDATE public.lounge_call_rings SET status = 'ended' WHERE room_id = p_room AND user_id = auth.uid() AND status = 'answered';
END $$;

CREATE OR REPLACE FUNCTION public.lounge_calls_tick() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.lounge_call_schedules; local_now timestamp := now() AT TIME ZONE 'Asia/Seoul'; due_at timestamptz; waiting uuid;
BEGIN
  FOR s IN SELECT * FROM public.lounge_call_schedules WHERE enabled AND extract(dow FROM local_now)::smallint = ANY(days) FOR UPDATE SKIP LOCKED LOOP
    due_at := (local_now::date + s.call_time) AT TIME ZONE 'Asia/Seoul';
    -- Within five minutes of its time (a late tick still rings), once, and not for a time already past when it was saved.
    CONTINUE WHEN now() < due_at OR now() >= due_at + interval '5 minutes';
    CONTINUE WHEN s.updated_at > due_at OR (s.last_rung_at IS NOT NULL AND s.last_rung_at >= due_at);
    UPDATE public.lounge_call_schedules SET last_rung_at = now() WHERE id = s.id;
    PERFORM public.lounge_call_start(s.user_id, s.character_id, s.id);
  END LOOP;
  UPDATE public.lounge_call_rings SET status = 'failed' WHERE status = 'due' AND created_at < now() - interval '3 minutes';
  -- A ring the server did not get, and a call nobody picked up.
  FOR waiting IN SELECT id FROM public.lounge_call_rings
    WHERE (status = 'due' AND created_at < now() - interval '40 seconds') OR (status = 'ringing' AND sent_at < now() - interval '55 seconds') LOOP
    PERFORM public.lounge_call_post(waiting);
  END LOOP;
  DELETE FROM public.lounge_call_rings WHERE created_at < now() - interval '30 days';
END $$;

-- Supabase exposes public functions over PostgREST: the first group is for the database only.
REVOKE ALL ON FUNCTION public.lounge_scheduled_calls_allowed(uuid), public.lounge_call_post(uuid), public.lounge_call_start(uuid, text, uuid), public.lounge_calls_tick() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_lounge_calls(text), public.save_lounge_call(uuid, text, text, smallint[], boolean), public.delete_lounge_call(uuid), public.mark_push_token_calls(text), public.test_lounge_call(text), public.answer_lounge_call(uuid), public.end_lounge_call(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_lounge_calls(text), public.save_lounge_call(uuid, text, text, smallint[], boolean), public.delete_lounge_call(uuid), public.mark_push_token_calls(text), public.test_lounge_call(text), public.answer_lounge_call(uuid), public.end_lounge_call(text) TO authenticated;

SELECT cron.schedule('lounge-scheduled-calls', '* * * * *', $$select public.lounge_calls_tick()$$);

NOTIFY pgrst, 'reload schema';
COMMIT;
