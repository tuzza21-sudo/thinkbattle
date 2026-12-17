// Isolated PostgreSQL (PGlite); no production database or paid model requests.
// Checks supabase/migrations/20270311000000_lounge_custom_portrait_monthly.sql: AI portraits per Korean calendar month.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '../node_modules/.cache/lounge-validation/node_modules/@electric-sql/pglite/dist/index.js';

const db = new PGlite();
const one = async (sql, args = []) => (await db.query(sql, args)).rows[0];
const ownerA = '00000000-0000-4000-8000-0000000000a1', ownerB = '00000000-0000-4000-8000-0000000000b2';
try {
  await db.exec(`CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY); CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;`);
  // lounge_month_start() comes from the photo migration (applied first in production); it is read from there, not copied.
  const monthly = await readFile('supabase/migrations/20261211000000_lounge_photo_monthly.sql', 'utf8');
  await db.exec(/CREATE OR REPLACE FUNCTION public\.lounge_month_start\(\)[\s\S]*?\$\$;/.exec(monthly)[0]);
  await db.exec(await readFile('supabase/migrations/20270311000000_lounge_custom_portrait_monthly.sql', 'utf8'));
  await db.query('insert into auth.users(id) values($1),($2)', [ownerA, ownerB]);
  const claim = async (owner = ownerA, limit = 3) => (await one('select claim_lounge_custom_portrait_month($1,$2,$3) c', [owner, 'c_x', limit])).c;
  const used = async (owner = ownerA) => (await one('select lounge_custom_portrait_month_used($1) n', [owner])).n;

  // Three a month; the fourth is stopped with the numbers, and another member is not affected.
  const made = [];
  for (let index = 0; index < 3; index++) { const result = await claim(); assert.equal(result.state, 'claimed'); assert.equal(result.used, index + 1); made.push(result.id); }
  assert.deepEqual(await claim(), { state: 'limit', used: 3, limit: 3 });
  assert.equal(await used(), 3);
  assert.equal((await claim(ownerB)).state, 'claimed', 'the count is per member');

  // A failed image gives its use back, once, and only to its owner; then one more may be made.
  assert.equal((await one('select release_lounge_custom_portrait_month($1,$2) r', [ownerB, made[0]])).r, false, 'not another member\'s use');
  assert.equal((await one('select release_lounge_custom_portrait_month($1,$2) r', [ownerA, made[0]])).r, true);
  assert.equal((await one('select release_lounge_custom_portrait_month($1,$2) r', [ownerA, made[0]])).r, false, 'a use is given back once');
  assert.equal(await used(), 2);
  assert.equal((await claim()).state, 'claimed');
  assert.equal((await claim()).state, 'limit');

  // Months are Korean calendar months: uses before the start of this month (KST) do not count, uses after it do.
  await db.query("update lounge_custom_portrait_uses set created_at = lounge_month_start() - interval '1 second' where owner_id=$1", [ownerA]);
  assert.equal(await used(), 0, 'the last second of last month is last month');
  assert.equal((await claim()).state, 'claimed', 'a new month begins with none used');
  await db.query("delete from lounge_custom_portrait_uses where owner_id=$1 and created_at < lounge_month_start()", [ownerA]);
  await db.query("update lounge_custom_portrait_uses set created_at = lounge_month_start() where owner_id=$1", [ownerA]);
  assert.equal(await used(), 1, 'the first instant of the month counts');
  assert.match((await one("select lounge_month_start()::text s")).s, /\+00$/);
  assert.equal((await one("select (lounge_month_start() AT TIME ZONE 'Asia/Seoul')::text s")).s.slice(8), '01 00:00:00', 'the month starts at 00:00 on the 1st in Korea');

  // Nobody but the server may call them.
  await db.query('SET ROLE authenticated');
  await assert.rejects(() => db.query('select claim_lounge_custom_portrait_month($1,$2,$3)', [ownerA, 'c_x', 3]), /permission denied/);
  await assert.rejects(() => db.query('select * from lounge_custom_portrait_uses'), /permission denied/);
  await db.query('RESET ROLE');
  await db.query('SET ROLE service_role');
  assert.equal((await claim(ownerB)).state, 'claimed');
  await db.query('RESET ROLE');
  console.log('lounge custom portrait sql: ok');
} finally { await db.close(); }
