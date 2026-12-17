-- (2026-12-17) A member's character portrait may be drawn by the AI, 3 times per Korean calendar month (each costs an image).
-- The server (api/lounge-characters.ts, service role) passes the number as p_limit. A use is counted when the claim is made
-- and taken back (deleted) when the image could not be made or stored, so a failed try costs nothing; the advisory lock
-- makes two requests at the same moment unable to pass the limit. Uploading a photo is not counted.
-- Apply after 20261211000000_lounge_photo_monthly.sql (it defines lounge_month_start()) and 20261102000000_lounge_custom_characters.sql.
BEGIN;

CREATE TABLE IF NOT EXISTS public.lounge_custom_portrait_uses(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lounge_custom_portrait_uses_owner ON public.lounge_custom_portrait_uses(owner_id, created_at);
ALTER TABLE public.lounge_custom_portrait_uses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.lounge_custom_portrait_uses FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.lounge_custom_portrait_uses TO service_role;

-- Server only: records one use when this month's count is below p_limit.
CREATE OR REPLACE FUNCTION public.claim_lounge_custom_portrait_month(p_owner uuid, p_character text, p_limit integer) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE used integer; made uuid;
BEGIN
  IF p_limit IS NULL OR p_limit < 0 THEN RAISE EXCEPTION 'invalid limit'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('lounge-custom-portrait-month:'||p_owner::text, 45));
  SELECT count(*) INTO used FROM public.lounge_custom_portrait_uses WHERE owner_id=p_owner AND created_at>=public.lounge_month_start();
  IF used >= p_limit THEN RETURN jsonb_build_object('state','limit','used',used,'limit',p_limit); END IF;
  INSERT INTO public.lounge_custom_portrait_uses(owner_id, character_id) VALUES(p_owner, left(p_character,40)) RETURNING id INTO made;
  DELETE FROM public.lounge_custom_portrait_uses WHERE owner_id=p_owner AND created_at<now()-interval '400 days';
  RETURN jsonb_build_object('state','claimed','id',made,'used',used+1,'limit',p_limit);
END $$;
REVOKE ALL ON FUNCTION public.claim_lounge_custom_portrait_month(uuid,text,integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_lounge_custom_portrait_month(uuid,text,integer) TO service_role;

-- Server only: takes a use back when the image failed. The lock is the claim's, so it waits for a claim in progress.
CREATE OR REPLACE FUNCTION public.release_lounge_custom_portrait_month(p_owner uuid, p_use uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE removed integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('lounge-custom-portrait-month:'||p_owner::text, 45));
  DELETE FROM public.lounge_custom_portrait_uses WHERE id=p_use AND owner_id=p_owner;
  GET DIAGNOSTICS removed = ROW_COUNT;
  RETURN removed > 0;
END $$;
REVOKE ALL ON FUNCTION public.release_lounge_custom_portrait_month(uuid,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_lounge_custom_portrait_month(uuid,uuid) TO service_role;

-- Server only: how many this month.
CREATE OR REPLACE FUNCTION public.lounge_custom_portrait_month_used(p_owner uuid) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT count(*)::integer FROM public.lounge_custom_portrait_uses WHERE owner_id=p_owner AND created_at>=public.lounge_month_start();
$$;
REVOKE ALL ON FUNCTION public.lounge_custom_portrait_month_used(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lounge_custom_portrait_month_used(uuid) TO service_role;

NOTIFY pgrst,'reload schema';
COMMIT;
