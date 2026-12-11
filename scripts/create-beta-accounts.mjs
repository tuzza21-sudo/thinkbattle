/**
 * Create beta/adult tester accounts via Supabase Auth admin API.
 * Usage: node --env-file=.env.local scripts/create-beta-accounts.mjs
 * Does not print secrets or passwords.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function loadEnvLocal() {
  const path = resolve(process.cwd(), '.env.local');
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
    const i = trimmed.indexOf('=');
    const key = trimmed.slice(0, i).trim();
    let value = trimmed.slice(i + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvLocal();

const base = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!base || !service) {
  console.error('Need SUPABASE_URL (or VITE_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const headers = {
  apikey: service,
  Authorization: `Bearer ${service}`,
  'Content-Type': 'application/json',
};

const password = process.env.BETA_ACCOUNT_PASSWORD || process.argv[2];
if (!password) {
  console.error('Usage: BETA_ACCOUNT_PASSWORD=... node --env-file=.env.local scripts/create-beta-accounts.mjs');
  console.error('   or: node --env-file=.env.local scripts/create-beta-accounts.mjs <password>');
  process.exit(1);
}

const accounts = [
  { email: 'beta13@saseok.kr', password, nickname: 'beta13', gender: 'undisclosed', kind: 'beta', note: 'beta13 tester' },
  { email: 'adult13@saseok.kr', password, nickname: 'adult13', gender: 'undisclosed', kind: 'adult', note: 'adult13 closest-stage tester' },
];

async function rest(path, init = {}) {
  const response = await fetch(`${base}${path}`, { ...init, headers: { ...headers, ...(init.headers || {}) } });
  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { ok: response.ok, status: response.status, body };
}

async function findUserByEmail(email) {
  // Prefer list filter when available
  const listed = await rest(`/auth/v1/admin/users?page=1&per_page=200`);
  if (listed.ok && listed.body?.users) {
    const hit = listed.body.users.find(u => (u.email || '').toLowerCase() === email.toLowerCase());
    if (hit) return hit;
  }
  return null;
}

async function ensureAuthUser(account) {
  const existing = await findUserByEmail(account.email);
  if (existing) {
    // Reset password to the requested one so login matches the ask
    const updated = await rest(`/auth/v1/admin/users/${existing.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        password: account.password,
        email_confirm: true,
        user_metadata: { nickname: account.nickname, gender: account.gender },
      }),
    });
    if (!updated.ok) throw new Error(`password reset failed for ${account.email}: ${updated.status} ${JSON.stringify(updated.body)}`);
    return { id: existing.id, created: false };
  }

  const created = await rest('/auth/v1/admin/users', {
    method: 'POST',
    body: JSON.stringify({
      email: account.email,
      password: account.password,
      email_confirm: true,
      user_metadata: { nickname: account.nickname, gender: account.gender },
    }),
  });
  if (!created.ok) throw new Error(`create failed for ${account.email}: ${created.status} ${JSON.stringify(created.body)}`);
  return { id: created.body.id, created: true };
}

async function waitForProfile(userId) {
  for (let i = 0; i < 10; i++) {
    const profile = await rest(`/rest/v1/users?id=eq.${userId}&select=id,email,nickname`);
    if (profile.ok && Array.isArray(profile.body) && profile.body[0]) return profile.body[0];
    await new Promise(r => setTimeout(r, 400));
  }
  return null;
}

async function ensureBetaTester(userId, note) {
  const upsert = await rest('/rest/v1/lounge_beta_testers', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ user_id: userId, note }),
  });
  if (!upsert.ok && upsert.status !== 409) {
    throw new Error(`beta tester upsert failed: ${upsert.status} ${JSON.stringify(upsert.body)}`);
  }
}

async function ensureAdultVerification(userId) {
  const upsert = await rest('/rest/v1/lounge_adult_verification', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ user_id: userId, method: 'self' }),
  });
  if (!upsert.ok && upsert.status !== 409) {
    throw new Error(`adult verification failed: ${upsert.status} ${JSON.stringify(upsert.body)}`);
  }
}

async function main() {
  console.log('Supabase:', base);
  console.log('LOUNGE_ADULT_MODE_USERS contains adult13?', (process.env.LOUNGE_ADULT_MODE_USERS || '').toLowerCase().includes('adult13@saseok.kr'));
  console.log('LOUNGE_ADULT_MODE_USERS sample emails:', (process.env.LOUNGE_ADULT_MODE_USERS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean).map(e => e.replace(/^(.).+(@.+)$/, '$1***$2')).join(', ') || '(empty)');

  for (const account of accounts) {
    const { id, created } = await ensureAuthUser(account);
    const profile = await waitForProfile(id);
    await ensureBetaTester(id, account.note);
    if (account.kind === 'adult') await ensureAdultVerification(id);
    console.log(JSON.stringify({
      email: account.email,
      id,
      auth: created ? 'created' : 'updated',
      profile: profile ? { nickname: profile.nickname, email: profile.email } : null,
      beta_tester: true,
      adult_verified: account.kind === 'adult',
    }));
  }

  // Smoke: password grant login (does not print tokens)
  for (const account of accounts) {
    const login = await fetch(`${base}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { apikey: process.env.VITE_SUPABASE_ANON_KEY || service, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: account.email, password: account.password }),
    });
    console.log(JSON.stringify({ email: account.email, login_ok: login.ok, status: login.status }));
  }
}

main().catch(err => {
  console.error(err.message || err);
  process.exit(1);
});
