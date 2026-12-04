import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadTs } from './lounge-ts-loader.mjs';

const { ELEVENLABS_API_KEY: key, LOUNGE_VOICE_IDS: voices } = process.env;
if (!key) throw new Error('Pass an env file containing ELEVENLABS_API_KEY with node --env-file.');
const load = path => loadTs(fileURLToPath(new URL(path, import.meta.url)));
const lounge = load('../src/lib/lounge.ts');
load('../src/lib/loungeLesson.ts');
const { loungeCallCasualGreetings, loungeCallGreetings, loungeCallGreetingUrl } = load('../src/lib/loungeScheduledCall.ts');
// Arguments pick clips: `jaeseok` both of a character's openings, `jaeseok:casual` only its 반말 one, `jaeseok:polite` only the other.
const picked = process.argv.slice(2);
const clips = [
  ...Object.keys(loungeCallGreetings).map(id => ({ id, casual: false, text: loungeCallGreetings[id] })),
  ...Object.keys(loungeCallCasualGreetings).map(id => ({ id, casual: true, text: loungeCallCasualGreetings[id] })),
].filter(clip => !picked.length || picked.some(arg => arg === clip.id || arg === `${clip.id}:${clip.casual ? 'casual' : 'polite'}`));
if (picked.length && !clips.length) throw new Error(`No scheduled call greeting for ${picked.join(', ')}`);

for (const { id, casual, text } of clips) {
  const voice = lounge.loungeEngineVoice('eleven', id, voices);
  if (!text || !voice) throw new Error(`No scheduled call greeting or voice for ${id}`);
  const speak = (voiceId, model) => fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_64`, {
    method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify(lounge.loungeElevenSpeechRequest(text, model, id)), signal: AbortSignal.timeout(20_000),
  });
  let response = await speak(voice, lounge.loungeElevenModel);
  // Use the same stand-in as a live call when the cloned voice is unavailable on the account.
  const standIn = lounge.loungeElevenStandIn(id);
  if (response.status === 401 && standIn && standIn !== voice) {
    await response.body?.cancel();
    response = await speak(standIn, lounge.loungeElevenModel);
  }
  if (!response.ok) throw new Error(`${id}: ElevenLabs returned ${response.status}`);
  const audio = Buffer.from(await response.arrayBuffer());
  if (!audio.length) throw new Error(`${id}: the greeting audio is empty`);
  const destination = new URL(`../public${loungeCallGreetingUrl(id, casual)}`, import.meta.url);
  await mkdir(new URL('.', destination), { recursive: true });
  await writeFile(destination, audio);
  console.log(`${id}${casual ? ' (반말)' : ''}: ${audio.length} bytes`);
}
