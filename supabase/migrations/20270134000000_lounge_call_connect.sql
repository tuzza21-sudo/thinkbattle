-- Accept a scheduled call, reopen its room and enable voice in a single transaction.
BEGIN;

ALTER TABLE public.lounge_call_rings ADD COLUMN IF NOT EXISTS answer_attempt uuid;
ALTER TABLE public.lounge_call_rings ADD COLUMN IF NOT EXISTS greeted_at timestamptz;

CREATE OR REPLACE FUNCTION public.connect_lounge_call(p_ring uuid, p_room text, p_attempt uuid, p_nickname text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE member uuid := auth.uid(); r public.voice_lounge_rooms; ring public.lounge_call_rings; latest_message bigint;
BEGIN
  IF member IS NULL THEN RAISE EXCEPTION '로그인이 필요합니다.'; END IF;
  IF p_attempt IS NULL THEN RETURN NULL; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('voice-lounge-solo:'||member::text,97));
  SELECT * INTO r FROM public.voice_lounge_rooms
    WHERE id=p_room AND host_id=member AND companion_chat AND capacity=1 AND space_id IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO ring FROM public.lounge_call_rings
    WHERE id=p_ring AND user_id=member AND room_id=r.id AND character_id=r.host_persona FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT coalesce(max(id),0) INTO latest_message FROM public.voice_lounge_messages WHERE room_id=r.id;
  IF ring.status='answered' AND ring.answer_attempt=p_attempt AND r.voice_on AND r.status='active' AND r.expires_at>now() THEN
    RETURN jsonb_build_object('room',to_jsonb(r),'greeted',ring.greeted_at IS NOT NULL,'latestMessage',latest_message);
  END IF;
  IF ring.status NOT IN ('ringing','missed') OR ring.sent_at IS NULL OR ring.sent_at<=now()-interval '3 minutes' THEN RETURN NULL; END IF;

  PERFORM public.resume_lounge_chat(r.id);
  PERFORM public.join_voice_lounge(r.id,p_nickname);
  IF r.status='lobby' THEN PERFORM public.control_voice_lounge(r.id,'start'); END IF;
  PERFORM public.set_voice_lounge_voice(r.id,true);
  UPDATE public.lounge_call_rings SET status='ended' WHERE room_id=r.id AND status='answered';
  UPDATE public.lounge_call_rings SET status='answered',answered_at=now(),answer_attempt=p_attempt WHERE id=p_ring;
  SELECT * INTO r FROM public.voice_lounge_rooms WHERE id=p_room;
  RETURN jsonb_build_object('room',to_jsonb(r),'greeted',false,'latestMessage',latest_message);
END $$;

-- A cancelled connection can end only the ring it accepted, even after a retry or another device answers.
CREATE OR REPLACE FUNCTION public.disconnect_lounge_call(p_ring uuid, p_room text, p_attempt uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  PERFORM 1 FROM public.voice_lounge_rooms WHERE id=p_room AND host_id=auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  UPDATE public.lounge_call_rings SET status='ended'
    WHERE id=p_ring AND room_id=p_room AND user_id=auth.uid() AND status='answered' AND answer_attempt=p_attempt;
  IF FOUND THEN UPDATE public.voice_lounge_rooms SET voice_on=false WHERE id=p_room; END IF;
END $$;

-- Only the API can record the text paired with the prepared voice clip. Retries return the same result.
CREATE OR REPLACE FUNCTION public.save_lounge_call_greeting(p_ring uuid, p_room text, p_attempt uuid, p_user uuid, p_character text, p_text text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.voice_lounge_rooms; ring public.lounge_call_rings;
BEGIN
  SELECT * INTO r FROM public.voice_lounge_rooms
    WHERE id=p_room AND host_id=p_user AND host_persona=p_character AND companion_chat AND capacity=1 AND space_id IS NULL FOR UPDATE;
  IF NOT FOUND OR NOT r.voice_on OR r.status<>'active' OR r.expires_at<=now() THEN RETURN false; END IF;
  SELECT * INTO ring FROM public.lounge_call_rings
    WHERE id=p_ring AND user_id=p_user AND room_id=p_room AND character_id=p_character AND status='answered' AND answer_attempt=p_attempt FOR UPDATE;
  IF NOT FOUND OR ring.answered_at<=now()-interval '3 minutes' THEN RETURN false; END IF;
  IF ring.greeted_at IS NOT NULL THEN RETURN true; END IF;
  IF r.ai_ticket_at>now()-interval '15 seconds' OR NOT EXISTS (
    SELECT 1 FROM public.voice_lounge_members WHERE room_id=p_room AND user_id=p_user AND active
      AND (speaking_restricted_until IS NULL OR speaking_restricted_until<=now())
  ) THEN RETURN false; END IF;

  UPDATE public.voice_lounge_rooms SET ai_turns=ai_turns+1 WHERE id=p_room RETURNING * INTO r;
  INSERT INTO public.voice_lounge_messages(room_id,nickname,kind,text) VALUES(p_room,'AI 사회자','host',p_text);
  -- The fixed greeting has no memory or relationship update to apply.
  UPDATE public.voice_lounge_turn_updates SET status='applied' WHERE room_id=p_room AND turn=r.ai_turns;
  UPDATE public.lounge_call_rings SET greeted_at=now() WHERE id=p_ring;
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION public.connect_lounge_call(uuid,text,uuid,text), public.disconnect_lounge_call(uuid,text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.connect_lounge_call(uuid,text,uuid,text), public.disconnect_lounge_call(uuid,text,uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.save_lounge_call_greeting(uuid,text,uuid,uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_lounge_call_greeting(uuid,text,uuid,uuid,text,text) TO service_role;
NOTIFY pgrst, 'reload schema';
COMMIT;
