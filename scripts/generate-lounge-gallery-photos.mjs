// Generates the gallery photos on the character pages: two scenes from each lounge character's own day, drawn from
// their portrait with the OpenAI image edit API (paid, one request each) so the face stays the same person.
//   node scripts/generate-lounge-gallery-photos.mjs [--only=auditor,ina] [--overwrite] [--model=gpt-image-2] [--quality=low]
// Needs OPENAI_API_KEY in .env.local and Python with Pillow. Writes public/lounge/gallery/<id>-<n>.webp (768x1152);
// the captions shown under them are in src/lib/loungeCharacters.ts (gallery).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local', quiet: true });
const options = Object.fromEntries(process.argv.slice(2).map(arg => { const [key, value = 'true'] = arg.replace(/^--/, '').split('='); return [key, value]; }));
const model = options.model || 'gpt-image-2', quality = options.quality || 'low';
if (!process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is required in .env.local');

const common = 'Use case: identity-preserve. A candid photo from the everyday life of the entirely fictional person in the supplied portrait, as if posted on their own social feed: keep the same face, hairstyle, age, skin tone and general look. Natural, unposed moment, vertical 2:3 frame. Realistic lifestyle photography, natural skin and fabric texture, soft natural light, shallow depth of field. The person must not resemble any real person or celebrity. Tasteful and fully clothed. No readable text, no logos, no watermark.';
const scenes = {
  jaeseok: { portrait: 'host-witty-v3.webp', shots: [
    `${common} He sits alone in the back row of an empty old cinema late at night, a paper cup of coffee in one hand and a dog-eared script on his knee, watching the screen glow with a faint amused smile. Dark charcoal knit, warm projector light cutting through dust.`,
    `${common} Early morning at a small street-food stall after an all-night shoot, he eats a bowl of hot noodle soup on a plastic stool, his dark jacket over the chair, tired but laughing at something off-frame. Steam, soft blue dawn light.`,
  ] },
  ina: { portrait: 'host-seoyeon-v1.webp', shots: [
    `${common} A lazy Sunday morning in her bright apartment, she sits cross-legged on the sofa in a soft cream knit with a mug of tea and an open paperback, a cat curled beside her, smiling at the camera as if caught reading. Sunlight through linen curtains, plants and stacked books.`,
    `${common} She browses the shelves of a cozy second-hand bookshop in the evening, pulling out an old book and glancing back over her shoulder with a teasing smile, her long soft waves over a camel cardigan. Warm lamp light, rows of worn spines without readable titles.`,
  ] },
  auditor: { portrait: 'host-auditor-v3.webp', shots: [
    `${common} He is very tall with broad shoulders and a lean athletic build. A weekend evening in his own modern kitchen with a view of a river at dusk, he cooks a French dish in a cast-iron pan, sleeves of a navy knit pushed up, glancing at the camera with a warm, relaxed half-smile. Thin metal-frame glasses, warm pendant lights, fresh herbs on the counter.`,
    `${common} He is very tall with a lean athletic build. Just after an early-morning run along a riverside path, he stands in a black running jacket and shorts with a water bottle, slightly out of breath and smiling, glasses off and hanging at his collar. Soft golden sunrise light over the water and a bridge in the distance.`,
  ] },
  closer: { portrait: 'host-closer-v4.webp', shots: [
    `${common} Late at night he sits alone at the counter of a quiet whisky bar with his dark suit jacket off and his white shirt sleeves rolled, a glass of whisky and a closed folder beside him, looking down with a rare tired half-smile. Amber backlit bottles, deep shadows.`,
    `${common} A Sunday morning on a rooftop terrace, he reads a newspaper with no readable text in a relaxed dark knit and trousers, a cup of black coffee on a small table, looking up at the camera with a calm, assured look. Soft morning city light, potted olive trees.`,
  ] },
  velvet: { portrait: 'host-velvet-v7.webp', shots: [
    `${common} She stands alone in a dim private gallery after closing, studying a large abstract painting with her back half-turned, a glass of red wine in one hand, glancing at the camera over her shoulder with an enigmatic half-smile. Burgundy satin shirt, black blazer, long black hair with wine-coloured ends, a single spotlight.`,
    `${common} Late at night on the balcony of a hotel suite overlooking city lights, she leans on the railing in a black silk robe-style coat over her clothes, the stopped gold watch on her wrist, looking out into the night, poised and mysterious. Cool blue night with warm interior light behind her.`,
  ] },
  trickster: { portrait: 'host-trickster-v4.webp', shots: [
    `${common} Late at night after a recording, he stands alone in a quiet 24-hour convenience store, leaning on the counter by the window with a can of coffee in one hand, still in a black turtleneck and charcoal jacket, looking out at the empty street with a faint wry smile. Cool fluorescent light inside, a dark city street with a few lights outside, no readable text or logos anywhere.`,
    `${common} At a desk in his small study late at night, he edits a printed column draft with a red pen, sleeves of a black turtleneck pushed up, a laptop and a cold mug beside him, glancing up at the camera with one eyebrow raised as if you caught him rewriting a harsh line. Warm desk lamp, shelves of books softly blurred, no readable text on the pages or screen.`,
  ] },
  diplomat: { portrait: 'host-reporter-v1.webp', shots: [
    `${common} Off duty on a weekend afternoon, she rides a bicycle slowly along a tree-lined riverside path in a light ivory blouse and jeans, her long dark-brown waves blowing, laughing toward the camera. Soft spring sunlight and blossoms.`,
    `${common} Late at night she sits on the floor of her apartment with her back against the sofa, a laptop on her knees and a can of beer beside her, glasses pushed up into her hair, smirking at the screen as if she just found the perfect sentence. Warm desk lamp, city lights through the window.`,
  ] },
  interpreter: { portrait: 'host-interpreter-v2.webp', shots: [
    `${common} His day off: at a wooden desk by the window of his tidy apartment he repairs an old vintage transistor radio, the back panel open, a small screwdriver in hand and a soldering iron on a stand, sleeves of a cream knit pushed up, glancing up at the camera with a sheepish half-smile as if it is not going well. Soft afternoon light, a mug of tea, small parts in a dish.`,
    `${common} Late evening after an international forum, he sits alone on a leather bench in a quiet hotel lobby with his navy suit jacket folded beside him, white shirt with the top button undone, an interpreter's lanyard badge with no readable text and a paper cup of vending-machine coffee in his hands, looking toward the camera with a tired, warm smile. Warm lamp light, polished marble floor.`,
  ] },
  // 민서하 (2026-11-27): an attractive, athletic expedition documentarian in the wild, tasteful.
  explorer: { portrait: 'host-explorer-v1.webp', shots: [
    `${common} After a long day on the trail she sits on a flat rock at the edge of a turquoise glacial lake in Patagonia, boots off and bare feet in the cold water, the cobalt windbreaker tied around her waist and a fitted olive tank top showing her toned sun-tanned shoulders and arms, hair loose and blowing in the wind, laughing at the camera with a teasing look. Golden late-afternoon light, granite peaks behind.`,
    `${common} Night at a lakeside camp under a sky full of southern stars, she sits at the open door of a small tent wrapped in a sleeping bag up to her waist, a headlamp pushed up on her forehead, holding an enamel mug of hot mate with both hands and smiling softly at the camera, cheeks flushed from the cold, loose hair over one shoulder. Warm lantern glow inside the tent, deep blue night outside.`,
  ] },
  // 한소율 (2026-12-08): Hannam-dong wine sommelier off duty and after closing.
  soyul: { portrait: 'host-soyul-v1.webp', shots: [
    `${common} On her day off she browses a sunny outdoor fruit market stall, holding a ripe peach up to smell it with eyes half-closed and a soft smile, long black hair over one shoulder, a simple cream knit and dark jeans under a light jacket instead of her apron. Warm morning light, crates of fruit softly blurred, no readable signs or labels.`,
    `${common} After closing she sits alone at her own empty wine-bar counter with her apron completely off and draped over a nearby stool, black shirt sleeves rolled and no apron on her body, holding a simple stemless glass of cloudy natural red wine in both hands near her chin, looking tired but warmly at the camera with a soft half-smile. Low amber lamps only, empty bar stools, shelves of bottles out of focus, quiet late-night mood, no pouring, no customers, no readable labels.`,
  ] },
  guide: { portrait: 'host-guide-v2.webp', shots: [
    `${common} He is very tall, about 188 cm, with long legs and broad shoulders, photographed from a slightly low angle so his height shows. At dawn on a small stone bridge over a quiet Venice canal, he stands in a cream linen shirt with the sleeves rolled and a light scarf at the neck, a jacket slung over one shoulder, holding a paper cup of espresso and glancing at the camera with a sleepy, teasing grin. Short dark curly hair, a light trimmed stubble. Pastel pink morning light on old brick houses, a moored gondola, an empty street. No readable signs.`,
    `${common} He is very tall, about 188 cm, with broad shoulders. A late evening in a tiny Florence trattoria after his group has gone to bed, he sits alone at a small wooden table with his jacket on the chair, a plate of pasta and a glass of water in front of him and a small notebook with tomorrow's plan beside it, looking up at the camera with a tired but warm grin. Short dark curly hair, a light trimmed stubble, cream linen shirt with the sleeves rolled. Warm lamp light, old brick walls. Nothing readable on the notebook or on any sign.`,
  ] },
};

const targets = options.only ? options.only.split(',') : Object.keys(scenes);
const folder = join(tmpdir(), 'lounge-gallery-photos'); mkdirSync(folder, { recursive: true });
mkdirSync(join('public', 'lounge', 'gallery'), { recursive: true });
const python = (code, ...args) => execFileSync('python', ['-c', code, ...args]);
async function edit(portrait, prompt, file, fidelity) {
  const form = new FormData();
  const source = join(folder, `${file}.source.png`);
  python('import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],"PNG")', join('public', 'lounge', portrait), source);
  form.append('model', model); form.append('prompt', prompt); form.append('size', '1024x1536'); form.append('quality', quality); form.append('n', '1');
  if (fidelity) form.append('input_fidelity', 'high');
  form.append('image', new Blob([readFileSync(source)], { type: 'image/png' }), 'portrait.png');
  const response = await fetch('https://api.openai.com/v1/images/edits', { method: 'POST', headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: form });
  rmSync(source, { force: true });
  return { response, body: await response.json().catch(() => null) };
}
async function draw(id, index) {
  const { portrait, shots } = scenes[id];
  const file = `${id}-${index + 1}.webp`, output = join('public', 'lounge', 'gallery', file);
  if (existsSync(output) && options.overwrite !== 'true') { console.log(`skip ${file}: exists (use --overwrite)`); return; }
  let { response, body } = await edit(portrait, shots[index], file, true);
  // Models without the high-fidelity option reject it; the prompt alone then keeps the face.
  if (!response.ok && /input_fidelity/.test(body?.error?.message ?? '')) ({ response, body } = await edit(portrait, shots[index], file, false));
  if (!response.ok) throw new Error(`${file}: ${response.status} ${body?.error?.code ?? ''} ${body?.error?.message ?? ''}`.trim());
  const encoded = body?.data?.[0]?.b64_json;
  if (!encoded) throw new Error(`${file}: the response contained no image data`);
  const png = join(folder, `${file}.png`);
  writeFileSync(png, Buffer.from(encoded, 'base64'));
  python('import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert("RGB");im=im.resize((768,1152),Image.LANCZOS);im.save(sys.argv[2],"WEBP",quality=82,method=6)', png, output);
  rmSync(png, { force: true });
  console.log(`saved ${output}`);
}
for (const id of targets) if (!scenes[id]) throw new Error(`Unknown character: ${id}`);
// Three at a time; one that fails is reported and the rest go on.
const jobs = targets.flatMap(id => scenes[id].shots.map((_, index) => () => draw(id, index)));
const failures = [];
await Promise.all(Array.from({ length: 3 }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await job().catch(error => { failures.push(error.message); console.error(error.message); }); }));
if (failures.length) { console.error(`${failures.length} failed`); process.exit(1); }
