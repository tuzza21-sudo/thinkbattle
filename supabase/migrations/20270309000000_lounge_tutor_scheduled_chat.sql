-- English lesson rooms (teachertutor / interpretertutor): a scheduled "call" opens as normal chat
-- with lesson cards, not LiveKit voice mode. Other characters still get voice_on on accept.
BEGIN;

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
  -- Same attempt may reconnect: tutor lesson rooms stay in chat (voice_on false).
  IF ring.status='answered' AND ring.answer_attempt=p_attempt AND r.status='active' AND r.expires_at>now()
     AND (r.voice_on OR r.host_persona IN ('teachertutor','interpretertutor')) THEN
    RETURN jsonb_build_object('room',to_jsonb(r),'greeted',ring.greeted_at IS NOT NULL,'latestMessage',latest_message);
  END IF;
  IF ring.status NOT IN ('ringing','missed') OR ring.sent_at IS NULL OR ring.sent_at<=now()-interval '3 minutes' THEN RETURN NULL; END IF;

  PERFORM public.resume_lounge_chat(r.id);
  PERFORM public.join_voice_lounge(r.id,p_nickname);
  IF r.status='lobby' THEN PERFORM public.control_voice_lounge(r.id,'start'); END IF;
  -- Romance / companion schedules keep phone mode; English lesson rooms stay chat for LoungeLessonBar.
  IF r.host_persona NOT IN ('teachertutor','interpretertutor') THEN
    PERFORM public.set_voice_lounge_voice(r.id,true);
  END IF;
  UPDATE public.lounge_call_rings SET status='ended' WHERE room_id=r.id AND status='answered';
  UPDATE public.lounge_call_rings SET status='answered',answered_at=now(),answer_attempt=p_attempt WHERE id=p_ring;
  SELECT * INTO r FROM public.voice_lounge_rooms WHERE id=p_room;
  RETURN jsonb_build_object('room',to_jsonb(r),'greeted',false,'latestMessage',latest_message);
END $$;

NOTIFY pgrst, 'reload schema';
COMMIT;
