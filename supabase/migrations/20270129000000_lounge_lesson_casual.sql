-- 차유진's English lessons (teachertutor, 2026-11-29, by the owner): where 문정우 says why Koreans mix an expression up,
-- she shows how a native says it to a close friend. Each expression gets that line ({say, note}, filled in by the server,
-- action lesson-enrich), and a lesson's correction of the member's words keeps the friend's version of them.
-- Apply by hand in the Supabase SQL editor (after 20270119000000). Until then the code works without both columns.
BEGIN;

ALTER TABLE public.lounge_english_items ADD COLUMN IF NOT EXISTS casual jsonb
  CHECK (casual IS NULL OR (jsonb_typeof(casual) = 'object' AND length(casual::text) <= 600));
ALTER TABLE public.lounge_english_attempts ADD COLUMN IF NOT EXISTS casual text NOT NULL DEFAULT ''
  CHECK (length(casual) <= 400);

COMMIT;
