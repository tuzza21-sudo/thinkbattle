-- Apply in the Supabase SQL editor after 20270130000000_lounge_admin_reported_only.sql.
--
-- (2026-12-02, by the owner) The accounts the operator made for testing read in full in the admin conversation view,
-- like the beta testers: the owner's own accounts and the stu1-5 / test1 test accounts. They are kept in their own list
-- instead of lounge_beta_testers, which would also cap their calls at the testers' monthly minutes
-- (lounge_call_tester). Ids only: the repository is public.
BEGIN;

CREATE TABLE IF NOT EXISTS public.lounge_staff_readable_accounts(
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 80),
  added_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lounge_staff_readable_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.lounge_staff_readable_accounts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.lounge_staff_readable_accounts TO service_role;

INSERT INTO public.lounge_staff_readable_accounts(user_id, note)
SELECT v.id::uuid, v.note FROM (VALUES
  ('afc454d9-bd70-4c96-9557-f90625852752', 'owner'),
  ('a84bdda0-ce56-4522-9136-a549b6dc81ad', 'owner'),
  ('d8771e72-7ae4-4402-b8cc-dc52e13bebff', 'owner kakao'),
  ('9df5e8a6-7d06-486f-82c5-657a37a89608', 'owner google'),
  ('2cad1843-1700-4cfd-a999-eb75cdcbe07d', 'stu1'),
  ('d130be3c-6960-4595-82c5-a2e6e860fd09', 'stu2'),
  ('95536d8f-c714-4959-8de7-eda7a6eeb6f3', 'stu3'),
  ('31f9ebb3-fc17-489e-a4f0-6c2f08666491', 'stu4'),
  ('57940f6a-d783-40fb-9fe7-048ca26c202c', 'stu5'),
  ('d5308457-5f52-4a79-9ee0-07513fb3748f', 'test1')
) AS v(id, note)
WHERE EXISTS (SELECT 1 FROM auth.users a WHERE a.id = v.id::uuid)
ON CONFLICT (user_id) DO NOTHING;

-- A beta tester or one of the operator's test accounts.
CREATE OR REPLACE FUNCTION public.lounge_staff_readable(p_user uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS (SELECT 1 FROM public.lounge_beta_testers t WHERE t.user_id=p_user)
    OR EXISTS (SELECT 1 FROM public.lounge_staff_readable_accounts s WHERE s.user_id=p_user);
$$;
REVOKE ALL ON FUNCTION public.lounge_staff_readable(uuid) FROM PUBLIC, anon, authenticated;

-- Every member of the room (and its host, and everyone who spoke in it) is a tester or a test account.
CREATE OR REPLACE FUNCTION public.lounge_room_all_testers(p_room text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS (SELECT 1 FROM public.voice_lounge_rooms r WHERE r.id=p_room AND public.lounge_staff_readable(r.host_id))
    AND NOT EXISTS (SELECT 1 FROM public.voice_lounge_members m WHERE m.room_id=p_room AND m.user_id IS NOT NULL
      AND NOT public.lounge_staff_readable(m.user_id))
    AND NOT EXISTS (SELECT 1 FROM public.voice_lounge_messages g WHERE g.room_id=p_room AND g.user_id IS NOT NULL
      AND NOT public.lounge_staff_readable(g.user_id));
$$;
REVOKE ALL ON FUNCTION public.lounge_room_all_testers(text) FROM PUBLIC, anon, authenticated;

NOTIFY pgrst,'reload schema';
COMMIT;
