import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

// 2026-12-02 (by the owner): staff read a member's conversation only around a reported reply; beta testers' rooms in full.
test('the admin conversation view shows only reported parts, testers in full', () => {
  const sql = read('../supabase/migrations/20270130000000_lounge_admin_reported_only.sql');
  const view = sql.slice(sql.indexOf('FUNCTION public.admin_lounge_room_messages'), sql.indexOf('FUNCTION public.admin_lounge_user_activity'));
  assert.match(view, /full_view := public\.lounge_room_all_testers\(p_room\)/, 'a room reads in full only when everyone is a tester');
  assert.match(view, /CASE WHEN full_view THEN/, 'the whole conversation only for testers');
  assert.match(view, /o\.n BETWEEN h\.n-6 AND h\.n\+2/, 'otherwise only the lines around a reported reply');
  assert.match(view, /INSERT INTO public\.lounge_admin_access_log/, 'every opening is still logged');
  assert.equal((view.match(/FROM public\.voice_lounge_messages WHERE room_id=p_room ORDER BY id LIMIT 2000/g) ?? []).length, 1, 'one full read, inside the tester branch');

  // The operator's own test accounts read in full too, without joining the testers (whose calls are capped).
  const readable = read('../supabase/migrations/20270131000000_lounge_staff_readable_accounts.sql');
  assert.match(readable, /lounge_staff_readable_accounts s WHERE s\.user_id=p_user/, 'the test accounts list counts');
  assert.match(readable, /AND NOT public\.lounge_staff_readable\(g\.user_id\)/, 'everyone who spoke must be readable');
  assert.doesNotMatch(readable, /INSERT INTO public\.lounge_beta_testers/, 'not made testers');
  assert.doesNotMatch(readable, /@/, 'no e-mail addresses in the public repository');

  const ui = read('../src/components/LoungeAdminActivity.tsx');
  assert.match(ui, /readsInFull\(room\.fullView\) \|\| room\.reportCount/, 'a room without reports has no button to open it');
  // 2026-12-05 (by the owner): before launch everything reads. The older database functions (20270130 not applied) send
  // no fullView/scope: that is a full read, not "nothing to see".
  assert.match(ui, /const readsInFull = \(fullView: boolean \| undefined\) => fullView !== false;/, 'a missing fullView reads in full');
  assert.match(ui, /const partialScope = \(scope: LoungeAdminConversation\['scope'\]\) => scope === 'reported' \|\| scope === 'none';/, 'only a reported or empty scope is partial');
  assert.doesNotMatch(ui, /conversation\.scope !== 'tester'/, 'a missing scope is not shown as hidden');

  const legal = read('../src/components/LegalPage.tsx');
  assert.match(legal, /운영자는 회원이 신고한 답변과 그 앞뒤 대화만 열람하며/, 'the privacy notice says what the code does');
  assert.doesNotMatch(legal, /아무도 볼 수 없/, 'no promise the code cannot keep');
});
