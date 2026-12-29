BEGIN;

INSERT INTO public.lounge_house_characters(id) VALUES ('handogyeom') ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.voice_lounge_rooms
  ADD CONSTRAINT voice_lounge_rooms_han_dogyeom_private_chat_check CHECK (
    host_persona <> 'handogyeom' OR (capacity = 1 AND space_id IS NULL AND companion_chat AND NOT voice_on AND NOT guided_session)
  );

-- The generic join RPC can fill a vacant seat. A support chat stays owner-only even when its owner is away.
CREATE FUNCTION public.guard_lounge_dogyeom_member() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.voice_lounge_rooms
    WHERE id = NEW.room_id AND host_persona = 'handogyeom' AND host_id IS DISTINCT FROM NEW.user_id
  ) THEN
    RAISE EXCEPTION '이 대화는 방을 연 사람만 들어갈 수 있어요.';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_lounge_dogyeom_member() FROM PUBLIC;

CREATE TRIGGER guard_lounge_dogyeom_member BEFORE INSERT OR UPDATE OF room_id, user_id
  ON public.voice_lounge_members FOR EACH ROW EXECUTE FUNCTION public.guard_lounge_dogyeom_member();

-- Keep messages in the chat history without duplicating them in the companion recorder's queue.
CREATE OR REPLACE FUNCTION public.queue_voice_lounge_turn() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.voice_lounge_rooms; said text;
BEGIN
  SELECT * INTO r FROM public.voice_lounge_rooms
    WHERE id = NEW.room_id AND companion_chat AND host_persona <> 'handogyeom';
  IF FOUND THEN
    SELECT text INTO said FROM public.voice_lounge_messages
      WHERE room_id = NEW.room_id AND kind = 'human' AND id < NEW.id
        AND id > coalesce((SELECT max(id) FROM public.voice_lounge_messages WHERE room_id = NEW.room_id AND kind = 'host' AND id < NEW.id), 0)
      ORDER BY id DESC LIMIT 1;
    INSERT INTO public.voice_lounge_turn_updates(room_id, turn, user_id, character_id, user_text, reply, message_id)
      VALUES (r.id, r.ai_turns, r.host_id, r.host_persona, coalesce(said, ''), NEW.text, NEW.id) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

COMMIT;
