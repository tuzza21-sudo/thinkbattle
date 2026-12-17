import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadTs } from './lounge-ts-loader.mjs';

const { seoFor, seoJsonLd, seoRobots } = loadTs(fileURLToPath(new URL('../src/lib/seo.ts', import.meta.url)));
const { seoGuides, seoLoungePages, seoHome, seoHomeFaq, seoCharacterPortrait } = loadTs(fileURLToPath(new URL('../src/lib/seoContent.ts', import.meta.url)));
const { callPositioning } = loadTs(fileURLToPath(new URL('../src/lib/seoPositioning.ts', import.meta.url)));
const { buildSitemap, buildLlmsTxt, buildLlmsFullTxt, renderPage, bodyFor, pagesToWrite, quietPagesToWrite, fileFor } = await import('./seo-build.mjs');
const { loungeListedCharacters: loungeCharacters } = loadTs(fileURLToPath(new URL('../src/lib/loungeCharacters.ts', import.meta.url)));
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the sitemap lists the home at the bare domain, the keyword and practice pages, the introduction, the guide and every character page; the legal pages and the draft plans are open but not offered to search', () => {
  const sitemap = buildSitemap('2026-11-14');
  for (const path of ['/', ...seoGuides.map(guide => guide.path), '/lounge/about', '/lounge/guide', ...loungeCharacters.map(character => `/lounge/characters/${character.id}`)]) {
    assert.ok(sitemap.includes(`<loc>https://saseok.kr${path}</loc>`), `${path} is in the sitemap`);
    assert.equal(seoFor(path)?.noindex, false, `${path} can be indexed`);
  }
  assert.ok(!sitemap.includes('/lounge</loc>'), '/lounge is not an address of its own');
  assert.ok(!sitemap.includes('/lounge/characters/shaman') && !buildLlmsTxt().includes('/lounge/characters/shaman') && !buildLlmsFullTxt().includes('이한결'), '이한결 is off the site (2026-11-30)');
  for (const path of ['/terms', '/privacy', '/account-deletion', '/lounge/pricing']) {
    assert.ok(!sitemap.includes(`<loc>https://saseok.kr${path}</loc>`), `${path} is not in the sitemap`);
    const seo = seoFor(path);
    assert.equal(seo.noindex, true, `${path} is no-index`);
    assert.equal(seoRobots(seo), 'noindex, follow', `${path} still passes its links on`);
  }
  assert.deepEqual(quietPagesToWrite().map(page => page.path), ['/terms', '/privacy', '/account-deletion', '/lounge/pricing']);
  assert.equal(seoRobots(seoFor('/lounge/lounge-abc')), 'noindex, nofollow', 'rooms pass nothing on');
});

test('every character has its own title and a description of search length', () => {
  const titles = new Set();
  for (const character of loungeCharacters) {
    const seo = seoFor(`/lounge/characters/${character.id}`);
    assert.ok(seo.title.includes(character.name) && seo.title.includes('사석'));
    assert.ok(seo.description.length <= 150 && seo.description.includes('AI'), 'description is short and says it is AI');
    titles.add(seo.title);
  }
  assert.equal(titles.size, loungeCharacters.length, 'titles are distinct');
});

test('rooms, places and staff screens are kept out of search, and the home redirect shares the lounge address', () => {
  for (const path of ['/lounge/lounge-abc', '/lounge/spaces/hotel-lounge', '/lounge/characters/unknown', '/lounge/settings', '/lounge/chats', '/super-admin', '/admin', '/battle/new', '/history']) {
    assert.equal(seoFor(path)?.noindex, true, `${path} is noindex`);
  }
  assert.equal(seoFor('/').path, '/');
  assert.equal(seoFor('/lounge').path, '/', '/lounge names the bare domain as its address');
  assert.equal(seoFor('/lounge/').path, '/');
  assert.equal(seoFor('/debate'), null, 'the other service keeps its own titles');
});

test('robots.txt blocks the private paths and points to the sitemap; vercel.json adds the header for them', () => {
  const robots = read('public/robots.txt');
  for (const path of ['/api/', '/super-admin', '/admin', '/lounge/spaces', '/lounge/lounge-']) assert.ok(robots.includes(`Disallow: ${path}`), path);
  assert.ok(robots.includes('Sitemap: https://saseok.kr/sitemap.xml'));
  assert.ok(!/Disallow: \/lounge\s*$/m.test(robots) && !/Disallow: \/\s*$/m.test(robots), 'the public pages are not blocked');
  const header = JSON.parse(read('vercel.json')).headers.find(item => /super-admin/.test(item.source) && item.headers.some(entry => entry.key === 'X-Robots-Tag'));
  assert.ok(header && /super-admin/.test(header.source) && /lounge\/lounge-/.test(header.source));
  for (const screen of ['settings', 'chats', 'friends', 'personas', 'create', 'payment']) assert.ok(header.source.includes(`lounge/${screen}`), `${screen} carries the no-index header as well`);
});

test('index.html carries structured data for the organisation, site and app', () => {
  const html = read('index.html');
  const match = html.match(/<script type="application\/ld\+json" id="seo-jsonld">(.*?)<\/script>/s);
  const graph = JSON.parse(match[1])['@graph'];
  assert.deepEqual(graph.map(item => item['@type']).sort(), ['Organization', 'WebSite']);
  for (const marker of ['<!--seo:start-->', '<!--seo:end-->', '<!--seo:body-->']) assert.ok(html.includes(marker), marker);
});

const keywords = ['AI 컴패니언', 'AI 전화', 'AI 통화', '음성 채팅', '음성 컴패니언', '캐릭터 채팅'];

test('the keyword pages cover the search terms, each with its own title, a short description and questions', () => {
  const text = seoGuides.map(guide => `${guide.title} ${guide.h1} ${guide.lead} ${guide.sections.map(section => section.paragraphs.join(' ')).join(' ')}`).join(' ');
  for (const keyword of keywords) assert.ok(text.includes(keyword), `${keyword} is on a keyword page`);
  assert.equal(new Set(seoGuides.map(guide => guide.title)).size, seoGuides.length);
  assert.equal(new Set(seoGuides.map(guide => guide.description)).size, seoGuides.length);
  for (const guide of seoGuides) {
    assert.ok(guide.description.length <= 110, `${guide.path} description is short`);
    assert.ok(guide.faq.length >= 4 && guide.related.every(path => seoGuides.some(other => other.path === path)));
    assert.equal(seoFor(guide.path).noindex, false);
  }
});

test('the static page of an address carries its own head, text and structured data', () => {
  const template = read('index.html');
  for (const page of pagesToWrite()) {
    const html = renderPage(template, page);
    assert.ok(html.includes(`<title>${page.title.replace(/&/g, '&amp;')}</title>`), `${page.path} title`);
    assert.ok(html.includes(`<link rel="canonical" href="https://saseok.kr${page.path}" />`), `${page.path} canonical`);
    assert.ok(html.includes('<meta name="robots" content="index, follow'), `${page.path} is open to search`);
    assert.ok(/<div id="root"><div id="seo-static"><main><h1>/.test(html), `${page.path} has text in the page for crawlers that run no script`);
    assert.ok(html.includes('<a href="/">') && /<a href="\/(ai-companion|ai-call|voice-chat|character-chat)">/.test(html), `${page.path} links to the other pages`);
    const ld = html.match(/<script type="application\/ld\+json" id="seo-jsonld">(.*?)<\/script>/s);
    assert.ok(ld, `${page.path} has structured data`);
    const graph = JSON.parse(ld[1])['@graph'];
    assert.ok(graph.some(item => item['@type'] === 'Organization'));
    assert.ok(!html.includes('<!--seo:'), `${page.path} has no marker left`);
    assert.ok(fileFor(page.path).endsWith('index.html'));
  }
  const home = JSON.parse(renderPage(template, pagesToWrite()[0]).match(/id="seo-jsonld">(.*?)<\/script>/s)[1])['@graph'];
  assert.deepEqual(home.map(item => item['@type']).sort(), ['FAQPage', 'Organization', 'WebApplication', 'WebPage', 'WebSite']);
  const offers = home.find(item => item['@type'] === 'WebApplication').offers;
  assert.deepEqual(offers.map(item => item.price), [0, 20000]);
});

test('a character page shares the character portrait and never marks a made-up character as a real person', () => {
  for (const character of loungeCharacters) {
    const seo = seoFor(`/lounge/characters/${character.id}`);
    assert.equal(seo.image.url, `https://saseok.kr${seoCharacterPortrait(character)}`);
    assert.ok(existsSync(new URL(`../public${seoCharacterPortrait(character)}`, import.meta.url)), `${character.id} portrait exists`);
    const graph = seoJsonLd(seo)['@graph'];
    assert.ok(!graph.some(item => item['@type'] === 'Person'), 'a made-up character is never marked as a real person');
    assert.ok(graph.some(item => item['@type'] === 'BreadcrumbList'));
    assert.ok(!graph.some(item => item['@type'] === 'FAQPage'), 'a character page shows no FAQ, so its structured data carries none');
  }
});

test('llms.txt lists the pages and llms-full.txt carries the text, both in Korean', () => {
  const short = buildLlmsTxt();
  const full = buildLlmsFullTxt();
  for (const guide of seoGuides) assert.ok(short.includes(`https://saseok.kr${guide.path}`) && full.includes(guide.h1));
  for (const character of loungeCharacters) assert.ok(short.includes(`/lounge/characters/${character.id}`));
  assert.ok(short.startsWith('# 사석') && /가상의 인물/.test(short) && /만 18세/.test(short));
  assert.ok(/20,000원/.test(short) && !/150,000원/.test(short), "the yearly pass is off sale (2026-11-26)");
});

test('no search or answer engine is shut out, and the build writes the static pages', () => {
  const robots = read('public/robots.txt');
  assert.ok(!/User-agent:\s*(GPTBot|OAI-SearchBot|ClaudeBot|Claude-SearchBot|PerplexityBot|Google-Extended|Yeti|Googlebot|Bingbot)/i.test(robots), 'no bot has a group of its own that could block it');
  assert.ok(/prerender-seo\.mjs/.test(read('package.json')));
  assert.ok(/llms/.test(read('vercel.json')));
});

test('the old domain (thinkfit.kr, with and without www) redirects every path to the same path on saseok.kr, permanently', () => {
  const redirects = JSON.parse(read('vercel.json')).redirects;
  for (const host of ['thinkfit.kr', 'www.thinkfit.kr']) {
    const rule = redirects.find(item => item.has?.some(entry => entry.type === 'host' && entry.value === host));
    assert.ok(rule, `${host} has a redirect`);
    assert.equal(rule.permanent, true);
    assert.equal(rule.source, '/(.*)', 'every path, API included');
    assert.equal(rule.destination, 'https://saseok.kr/$1', 'the path is kept');
  }
  assert.ok(redirects.every(item => item.has?.some(entry => entry.type === 'host')), 'no redirect applies to saseok.kr itself');
});

test('the page code, sitemap and share image name saseok.kr and never the old domain', () => {
  for (const file of ['index.html', 'src/lib/reportShare.ts', 'src/lib/seo.ts', 'src/lib/seoContent.ts', 'public/robots.txt']) assert.ok(!/thinkfit\.kr/.test(read(file)), `${file} has no thinkfit.kr`);
  assert.ok(buildSitemap('2026-11-17').split('<loc>').slice(1).every(entry => entry.startsWith('https://saseok.kr/')));
});

test('the site is named 사석에서 and has real icon files at the addresses search engines ask for', () => {
  const html = read('index.html');
  assert.ok(html.includes('<meta property="og:site_name" content="사석에서" />'));
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json" id="seo-jsonld">(.*?)<\/script>/s)[1])['@graph'];
  assert.ok(seoJsonLd(seoFor('/'))['@graph'].some(item => item['@type'] === 'WebSite' && item.name === '사석에서' && item.alternateName.includes('사석')));
  assert.ok(graph.length >= 2);
  for (const link of ['/favicon.ico', '/favicon.svg', '/favicon-192.png', '/apple-touch-icon.png']) assert.ok(html.includes(`href="${link}"`), `${link} is linked`);
  const ico = readFileSync(new URL('../public/favicon.ico', import.meta.url));
  assert.deepEqual([...ico.subarray(0, 4)], [0, 0, 1, 0], '/favicon.ico is a real icon file, not the app page');
  for (const file of ['favicon-192.png', 'apple-touch-icon.png']) assert.ok(existsSync(new URL(`../public/${file}`, import.meta.url)), file);
  for (const page of pagesToWrite()) assert.ok(renderPage(html, page).includes('og:site_name" content="사석에서"'), page.path);
});

const template = read('index.html');
const metaOf = (html, pattern) => html.match(pattern)?.[1];
const headOf = path => renderPage(template, { path, ...seoFor(path) });

test('the introduction and the guide are open to search under their own title, description and address, in the server page and after the script', () => {
  const home = headOf('/');
  for (const path of ['/lounge/about', '/lounge/guide']) {
    const seo = seoFor(path);
    assert.equal(seo.noindex, false, `${path} is not no-index once the script runs`);
    assert.equal(seo.path, path);
    const html = headOf(path);
    assert.equal(metaOf(html, /<meta name="robots" content="([^"]*)"/), seoRobots(seo), `${path}: the server page and the script say the same about robots`);
    assert.ok(metaOf(html, /<meta name="robots" content="([^"]*)"/).startsWith('index, follow'), `${path} is index in the server page`);
    assert.equal(metaOf(html, /<link rel="canonical" href="([^"]*)"/), `https://saseok.kr${path}`, `${path} names itself as canonical, not the home`);
    assert.notEqual(metaOf(html, /<title>([^<]*)<\/title>/), metaOf(home, /<title>([^<]*)<\/title>/), `${path} has a title of its own`);
    assert.notEqual(metaOf(html, /<meta name="description" content="([^"]*)"/), metaOf(home, /<meta name="description" content="([^"]*)"/));
    assert.ok(/<div id="root"><div id="seo-static"><main><h1>/.test(html) && !html.includes(seoHome.h1), `${path} carries its own text in the server page, not the home's`);
    assert.ok(seo.description.length <= 110, `${path} description is short`);
  }
  assert.notEqual(seoFor('/lounge/about').title, seoFor('/lounge/guide').title);
  assert.deepEqual(seoLoungePages.map(page => page.path), ['/lounge/about', '/lounge/guide']);
});

test('the draft plans keep their own title and stay out of search in the server page and after the script; screens behind a login stay no-index', () => {
  const seo = seoFor('/lounge/pricing');
  assert.equal(seo.noindex, true);
  assert.notEqual(seo.title, seoHome.title);
  const html = headOf('/lounge/pricing');
  assert.equal(metaOf(html, /<meta name="robots" content="([^"]*)"/), 'noindex, follow');
  assert.equal(metaOf(html, /<link rel="canonical" href="([^"]*)"/), 'https://saseok.kr/lounge/pricing');
  assert.ok(html.includes('<h1>요금제(안)') && html.includes('20,000원'), 'the plans are in the server page');
  for (const path of ['/lounge/settings', '/lounge/chats', '/lounge/personas']) assert.equal(seoRobots(seoFor(path)), 'noindex, nofollow', path);
});

test('every front door leads with the characters who call, and says what is open today', () => {
  const oneLine = text => text.replace(/\s+/g, ' ');
  assert.ok(callPositioning.lead.includes('전화를 걸어 오고') && callPositioning.lead.includes('먼저'));
  assert.ok(/안드로이드 앱에서만 벨이 울리고/.test(callPositioning.scope) && /베타테스터/.test(callPositioning.scope) && /웹에서는 예약만 되고 벨은 울리지 않아요/.test(callPositioning.scope));
  assert.ok(!/모든 (이용자|회원)/.test(oneLine(`${callPositioning.lead} ${callPositioning.scope}`)) && !/매일/.test(`${callPositioning.lead} ${callPositioning.scope}`), 'no promise of a daily call to everyone');
  const home = seoFor('/');
  assert.ok(home.title.includes('전화 걸어 주는') && home.description.includes('전화를 걸어') && home.description.includes('베타'), 'the home title and description lead with the call and name its limit');
  assert.ok(seoHome.h1.includes(callPositioning.name) && seoHome.lead.startsWith(callPositioning.lead) && seoHome.lead.includes(callPositioning.scope));
  for (const page of [...seoLoungePages, seoGuides.find(guide => guide.path === '/ai-call')]) assert.ok(page.lead.startsWith(callPositioning.lead) && page.lead.includes('안드로이드 앱에서만 벨이 울리고'), `${page.path} leads with the call and its limit`);
  const short = buildLlmsTxt();
  assert.ok(short.split('\n')[2].includes(callPositioning.lead) && short.split('\n')[2].includes(callPositioning.scope), 'llms.txt opens with the call');
  assert.ok(buildLlmsFullTxt().split('\n')[2] === seoHome.lead);
  const ld = seoJsonLd(seoFor('/'))['@graph'].find(item => item['@type'] === 'WebApplication');
  assert.ok(ld.description.startsWith(callPositioning.lead) && ld.featureList[0].includes('예약 전화'));
  const popup = read('src/components/BetaRecruitPopup.tsx');
  assert.ok(popup.indexOf('먼저 전화를 걸어 오는') < popup.indexOf('자극적인') && /안드로이드 앱에서만 벨이 울리고/.test(popup) && !/로맨스/.test(popup), 'the beta call opens with the call');
  const spaces = read('src/components/LoungeSpaces.tsx');
  assert.ok(spaces.includes('callPositioning.name') && spaces.includes('callPositioning.scope') && spaces.includes('callPositioning.practice'), 'the home screen opens with the call, its limit and the practice');
  for (const file of ['src/components/LoungeIntroduction.tsx', 'src/components/LoungeGuide.tsx']) assert.ok(read(file).includes('callPositioning.lead'), `${file} opens with the call`);
});

test('the practice comes next: English, writing, negotiation and interview have pages of their own, found from the home and the files', () => {
  const wanted = { '/english-practice': ['AI 영어 회화', '내 영어 다듬기'], '/writing-practice': ['글쓰기 첨삭'], '/negotiation-practice': ['협상 연습'], '/interview-practice': ['면접'] };
  for (const [path, words] of Object.entries(wanted)) {
    const guide = seoGuides.find(item => item.path === path);
    assert.ok(guide, `${path} exists`);
    for (const word of words) assert.ok(`${guide.title} ${guide.h1} ${guide.lead}`.includes(word), `${path} says ${word}`);
    assert.equal(seoFor(path).noindex, false);
    assert.ok(buildSitemap('2026-12-17').includes(`<loc>https://saseok.kr${path}</loc>`) && buildLlmsTxt().includes(`https://saseok.kr${path}`));
    assert.ok(headOf(path).includes('<a href="/english-practice">') || path === '/english-practice');
  }
  assert.deepEqual(seoGuides.slice(0, 5).map(guide => guide.path), ['/ai-call', '/english-practice', '/writing-practice', '/negotiation-practice', '/interview-practice']);
  const homeBullets = seoHome.sections.find(section => section.heading.includes('실전 연습')).bullets.join(' ');
  for (const word of ['내 영어 다듬기', '글쓰기', '협상', '면접', '미술', '여행']) assert.ok(homeBullets.includes(word), `the home text names ${word}`);
  assert.ok(seoHome.sections[0].heading.includes('전화') && seoHome.sections[1].heading.includes('실전 연습'), 'the call is the first section and the practice the second');
  const full = buildLlmsFullTxt();
  for (const word of ['AI 영어 회화', '글쓰기 첨삭', '협상 연습', '압박 면접']) assert.ok(full.includes(word), `llms-full.txt carries ${word}`);
});

test('search text carries no adult-mode or flirting wording (docs/seo-geo.md), and keeps the 18+ notice', () => {
  const banned = /로맨스와 대담한 플러팅|대담한 플러팅|성인 유저|성인 사석|관능|카사노바|유혹/;
  const texts = [
    ...pagesToWrite().map(page => bodyFor(page)), ...quietPagesToWrite().map(page => bodyFor(page)), buildLlmsTxt(), buildLlmsFullTxt(),
    ...loungeCharacters.map(character => JSON.stringify(seoJsonLd(seoFor(`/lounge/characters/${character.id}`)))),
  ];
  for (const text of texts) assert.ok(!banned.test(text), `no banned wording: ${text.match(banned)?.[0]}`);
  const teacher = bodyFor(pagesToWrite().find(page => page.path === '/lounge/characters/teacher'));
  assert.ok(teacher.includes('영어') && !/플러팅|로맨스/.test(teacher), '차유진 is an English tutor in the static text');
  const first = teacher.match(/<h1>.*?<\/h1>.*?<p>(.*?)<\/p>/s)[1];
  assert.ok(/영어/.test(first) && !/연애|로맨스|플러팅/.test(first), "the first line of 차유진's page is about the English practice");
  assert.ok(/만 18세/.test(bodyFor(pagesToWrite()[0])) && /만 18세/.test(buildLlmsTxt()) && /만 18세/.test(seoLoungePages[0].sections[3].paragraphs[0]));
});

test('what the structured data says is on the screen: the home shows the questions its FAQPage carries, and a page with no visible questions carries none', () => {
  const spaces = read('src/components/LoungeSpaces.tsx');
  assert.ok(spaces.includes('seoHomeFaq.map') && spaces.includes('<SeoHomeFaq />'), 'the home screen lists the questions');
  const graph = seoJsonLd(seoFor('/'))['@graph'].find(item => item['@type'] === 'FAQPage');
  assert.deepEqual(graph.mainEntity.map(item => item.name), seoHomeFaq.map(item => item.question));
  for (const item of seoHomeFaq) assert.ok(bodyFor(pagesToWrite()[0]).includes(item.answer.slice(0, 30).replace(/&/g, '&amp;')), 'the static text has the same answers');
  const homeHtml = bodyFor(pagesToWrite()[0]);
  const folded = [...homeHtml.matchAll(/<details>(?:<summary>(.*?)<\/summary>)<p>(.*?)<\/p><\/details>/g)];
  const plain = text => text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  assert.deepEqual(folded.map(m => [plain(m[1]), plain(m[2])]), seoHomeFaq.map(item => [item.question, item.answer]), 'the static home has one closed <details> per question, with the same words as the FAQPage');
  assert.ok(!/<details[^>]*\sopen/.test(homeHtml), 'every question is closed at first');
  assert.ok(homeHtml.lastIndexOf('<details>') > homeHtml.indexOf('<nav aria-label="사석 안내">') && homeHtml.indexOf('</details></section><footer>') > 0, 'the questions are the last thing before the footer');
  assert.ok(/<SeoHomeFaq \/>\}\s*<footer className="lounge-footer"/.test(spaces), 'on the screen the questions are just above the footer');
  assert.ok(/<details key=\{item\.question\}><summary>\{item\.question\}<\/summary><p>\{item\.answer\}<\/p><\/details>/.test(spaces) && !/<details[^>]*\sopen/.test(spaces), 'the screen folds each question with <details>, closed at first');
  for (const path of ['/lounge/about', '/lounge/guide']) assert.ok(!seoJsonLd(seoFor(path))['@graph'].some(item => item['@type'] === 'FAQPage'), `${path} shows no questions, so it carries no FAQPage`);
  for (const guide of seoGuides) assert.ok(read('src/components/SeoGuidePage.tsx').includes('guide.faq.map') && seoJsonLd(seoFor(guide.path))['@graph'].some(item => item['@type'] === 'FAQPage'));
});

test('the static introduction and guide say what the screens say: one list of text for both', () => {
  const about = bodyFor(pagesToWrite().find(page => page.path === '/lounge/about'));
  const guide = bodyFor(pagesToWrite().find(page => page.path === '/lounge/guide'));
  const { loungePrograms } = loadTs(fileURLToPath(new URL('../src/lib/loungeIntroContent.ts', import.meta.url)));
  const { loungeGuideCards } = loadTs(fileURLToPath(new URL('../src/lib/loungeGuideContent.ts', import.meta.url)));
  for (const program of loungePrograms) assert.ok(about.includes(program.title), program.title);
  for (const card of loungeGuideCards) assert.ok(guide.includes(card.title.replace(/&/g, '&amp;')), card.title);
  assert.ok(read('src/components/LoungeIntroduction.tsx').includes("from '../lib/loungeIntroContent'") && read('src/components/LoungeGuide.tsx').includes("from '../lib/loungeGuideContent'"));
  assert.equal(loungeGuideCards[0].id, 'call', 'the guide opens with the call card');
});

test('the sitemap carries a date of its own for a page when one is known, and the build day otherwise', () => {
  const sitemap = buildSitemap('2026-12-17', page => page.path === '/lounge/about' ? '2026-12-01' : undefined);
  assert.ok(sitemap.includes('<loc>https://saseok.kr/lounge/about</loc><lastmod>2026-12-01</lastmod>'));
  assert.ok(sitemap.includes('<loc>https://saseok.kr/ai-call</loc><lastmod>2026-12-17</lastmod>'));
});
