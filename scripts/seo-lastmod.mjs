// The date a page's text last changed, for the sitemap: the day of the last commit that touched the files the page is written
// from. Without git history (a build that does not clone it) there is no answer and the sitemap falls back to the build day.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const cache = new Map();

/** YYYY-MM-DD of the newest commit that touched any of `files` (paths from the repository root), or undefined. */
export function lastCommitDate(files) {
  const key = files.join('\n');
  if (cache.has(key)) return cache.get(key);
  let date;
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', ...files], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) date = out;
  } catch { /* no git here */ }
  cache.set(key, date);
  return date;
}

const shared = ['src/lib/seoContent.ts', 'src/lib/seoPositioning.ts', 'src/lib/seo.ts', 'src/lib/loungePlans.ts'];
const sources = {
  guide: [...shared, 'src/lib/loungeGuideContent.ts', 'src/lib/loungeIntroContent.ts'],
  character: [...shared, 'src/lib/loungeCharacters.ts', 'src/lib/lounge.ts'],
};

/** The files a page's text comes from: the characters' file for a character page, the copy and plans for the rest. */
export const lastmodOf = page => lastCommitDate(page.kind === 'character' ? sources.character : sources.guide);
