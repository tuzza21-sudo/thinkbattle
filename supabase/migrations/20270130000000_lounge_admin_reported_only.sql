-- Apply in the Supabase SQL editor (migrations are not applied on merge). After 20261029000000_lounge_admin_activity.sql
-- and 20261212000000_lounge_reports_and_account_deletion.sql.
--
-- (2026-12-02, by the owner) Staff no longer read members' conversations. The super admin's conversation view shows:
--   * a room whose every member is a beta tester (lounge_beta_testers): the whole conversation, as before;
--   * any other room: only the replies a member reported, each with the 6 messages before it and the 2 after it, and
--     the reports themselves (a reported reply that is gone since, rewound or deleted, still shows from its copy);
--   * a room with no report: nothing.
-- Each opening is still written to lounge_admin_access_log. The member's activity list tells, per room, how many
-- reports it has and whether it can be read in full.
BEGIN;

-- Every member of the room (and its host, and everyone who spoke in it) is a beta tester.
CREATE OR REPLACE FUNCTION public.lounge_room_all_testers(p_room text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS (SELECT 1 FROM public.voice_lounge_rooms r WHERE r.id=p_room
      AND EXISTS (SELECT 1 FROM public.lounge_beta_testers t WHERE t.user_id=r.host_id))
    AND NOT EXISTS (SELECT 1 FROM public.voice_lounge_members m WHERE m.room_id=p_room AND m.user_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM public.lounge_beta_testers t WHERE t.user_id=m.user_id))
    AND NOT EXISTS (SELECT 1 FROM public.voice_lounge_messages g WHERE g.room_id=p_room AND g.user_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM public.lounge_beta_testers t WHERE t.user_id=g.user_id));
$$;
REVOKE ALL ON FUNCTION public.lounge_room_all_testers(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_lounge_room_messages(p_room text, p_user uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb; full_view boolean;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.voice_lounge_rooms WHERE id=p_room) THEN RAISE EXCEPTION 'room not found'; END IF;
  INSERT INTO public.lounge_admin_access_log(admin_id,action,target_user,room_id) VALUES(auth.uid(),'view_room',p_user,p_room);
  full_view := public.lounge_room_all_testers(p_room);
  SELECT jsonb_build_object(
    'scope', CASE WHEN full_view THEN 'tester'
      WHEN EXISTS (SELECT 1 FROM public.lounge_message_reports rep WHERE rep.room_id=p_room) THEN 'reported' ELSE 'none' END,
    'room', (SELECT jsonb_build_object('roomId',r.id,'topic',r.topic,'persona',r.host_persona,'space',s.name,'capacity',r.capacity,
        'status',r.status,'createdAt',r.created_at,'startedAt',r.started_at)
      FROM public.voice_lounge_rooms r LEFT JOIN public.voice_lounge_spaces s ON s.id=r.space_id WHERE r.id=p_room),
    'members', coalesce((SELECT jsonb_agg(jsonb_build_object('userId',m.user_id,'nickname',m.nickname,'joinedAt',m.joined_at,
        'warnings',m.moderation_warnings) ORDER BY m.joined_at) FROM public.voice_lounge_members m WHERE m.room_id=p_room),'[]'::jsonb),
    'reports', coalesce((SELECT jsonb_agg(jsonb_build_object('messageId',rep.message_id,'reason',rep.reason,'detail',rep.detail,
        'text',rep.message_text,'status',rep.status,'createdAt',rep.created_at) ORDER BY rep.created_at)
      FROM public.lounge_message_reports rep WHERE rep.room_id=p_room),'[]'::jsonb),
    'messages', CASE WHEN full_view THEN
        coalesce((SELECT jsonb_agg(jsonb_build_object('id',g.id,'userId',g.user_id,'nickname',g.nickname,'kind',g.kind,
            'text',g.text,'createdAt',g.created_at,'reported',EXISTS (SELECT 1 FROM public.lounge_message_reports rep WHERE rep.message_id=g.id)) ORDER BY g.id)
          FROM (SELECT * FROM public.voice_lounge_messages WHERE room_id=p_room ORDER BY id LIMIT 2000) g),'[]'::jsonb)
      ELSE
        coalesce((WITH ordered AS (
            SELECT g.*, row_number() OVER (ORDER BY g.id) AS n FROM public.voice_lounge_messages g WHERE g.room_id=p_room),
          hits AS (SELECT o.n FROM ordered o WHERE EXISTS (SELECT 1 FROM public.lounge_message_reports rep WHERE rep.message_id=o.id))
          SELECT jsonb_agg(jsonb_build_object('id',o.id,'userId',o.user_id,'nickname',o.nickname,'kind',o.kind,
            'text',o.text,'createdAt',o.created_at,'reported',EXISTS (SELECT 1 FROM public.lounge_message_reports rep WHERE rep.message_id=o.id)) ORDER BY o.id)
          FROM ordered o WHERE EXISTS (SELECT 1 FROM hits h WHERE o.n BETWEEN h.n-6 AND h.n+2)),'[]'::jsonb)
      END
  ) INTO result;
  RETURN result;
END $$;

-- One member: profile and the rooms still kept (up to 100, newest first), with each room's reports and whether it reads in full.
CREATE OR REPLACE FUNCTION public.admin_lounge_user_activity(p_user uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE result jsonb;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.users WHERE id=p_user) THEN RAISE EXCEPTION 'user not found'; END IF;
  INSERT INTO public.lounge_admin_access_log(admin_id,action,target_user) VALUES(auth.uid(),'view_user',p_user);
  SELECT jsonb_build_object(
    'profile', (SELECT jsonb_build_object('userId',u.id,'nickname',u.nickname,'email',u.email,'gender',u.gender,'ageGroup',u.age_group,
        'region',u.region,'provider',u.provider,'joinedAt',u.created_at,'lastSignInAt',a.last_sign_in_at,
        'tester',EXISTS (SELECT 1 FROM public.lounge_beta_testers t WHERE t.user_id=u.id))
      FROM public.users u LEFT JOIN auth.users a ON a.id=u.id WHERE u.id=p_user),
    'rooms', coalesce((
      SELECT jsonb_agg(to_jsonb(x) ORDER BY x."createdAt" DESC)
      FROM (
        SELECT r.id AS "roomId", r.topic, r.host_persona AS "persona", s.name AS "space", r.capacity, r.status,
          r.created_at AS "createdAt", r.started_at AS "startedAt", (r.host_id=p_user) AS "isHost",
          m.joined_at AS "joinedAt", m.moderation_warnings AS "warnings", m.speaking_restricted_until AS "restrictedUntil",
          m.restriction_reason AS "restrictionReason",
          (SELECT count(*)::int FROM public.voice_lounge_messages g WHERE g.room_id=r.id AND g.user_id=p_user AND g.kind='human') AS "messageCount",
          (SELECT count(*)::int FROM public.lounge_message_reports rep WHERE rep.room_id=r.id) AS "reportCount",
          public.lounge_room_all_testers(r.id) AS "fullView",
          coalesce((SELECT jsonb_agg(jsonb_build_object('userId',o.user_id,'nickname',o.nickname) ORDER BY o.joined_at)
            FROM public.voice_lounge_members o WHERE o.room_id=r.id AND o.user_id<>p_user),'[]'::jsonb) AS "others"
        FROM public.voice_lounge_members m
        JOIN public.voice_lounge_rooms r ON r.id=m.room_id
        LEFT JOIN public.voice_lounge_spaces s ON s.id=r.space_id
        WHERE m.user_id=p_user
        ORDER BY r.created_at DESC LIMIT 100
      ) x
    ),'[]'::jsonb)
  ) INTO result;
  RETURN result;
END $$;

REVOKE ALL ON FUNCTION public.admin_lounge_user_activity(uuid), public.admin_lounge_room_messages(text,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_lounge_user_activity(uuid), public.admin_lounge_room_messages(text,uuid) TO authenticated;

NOTIFY pgrst,'reload schema';
COMMIT;
