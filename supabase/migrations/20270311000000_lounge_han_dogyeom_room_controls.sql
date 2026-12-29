BEGIN;

ALTER TABLE public.voice_lounge_rooms
  DROP CONSTRAINT voice_lounge_rooms_han_dogyeom_private_chat_check,
  ADD CONSTRAINT voice_lounge_rooms_han_dogyeom_private_chat_check CHECK (
    host_persona <> 'handogyeom' OR (capacity = 1 AND space_id IS NULL AND companion_chat AND NOT guided_session)
  );

UPDATE public.voice_lounge_rooms
SET topic = '정신분석 대화'
WHERE host_persona = 'handogyeom' AND topic = '중장년 마음 상담';

COMMIT;
