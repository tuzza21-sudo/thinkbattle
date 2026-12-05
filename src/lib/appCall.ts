import { registerPlugin } from '@capacitor/core';
import { isSaseokApp } from './nativeApp';

/**
 * Keeps a voice call alive while the screen is off, in the Android app (2026-11-09): android/.../CallKeepAlivePlugin runs a
 * foreground service of type microphone (a "통화 중" notification) from when the call screen opens until it closes. Outside
 * the app these do nothing. A failure to start (the call still works while the app is on the screen) is not an error.
 */
const plugin = registerPlugin<{ start: () => Promise<void>; stop: () => Promise<void>; speaker: (options: { on: boolean }) => Promise<{ on: boolean }> }>('CallKeepAlive');

export async function startCallKeepAlive() {
  if (!isSaseokApp()) return;
  try { await plugin.start(); } catch (error) { console.warn('[call] keep-alive not started', error instanceof Error ? error.message : error); }
}

export async function stopCallKeepAlive() {
  if (!isSaseokApp()) return;
  try { await plugin.stop(); } catch { /* the service stops with the app */ }
}

/**
 * The call on the loudspeaker with the microphone kept open, like a phone call on speaker (2026-12-05): the character can
 * be cut off by voice. True only where the app did it (an app from before has no speaker() and says no); otherwise the
 * page lets the microphone go while the character speaks, as before. stop() puts the sound back as well.
 */
export async function setCallSpeaker(on: boolean) {
  if (!isSaseokApp()) return false;
  try { return (await plugin.speaker({ on })).on === true; } catch { return false; }
}
