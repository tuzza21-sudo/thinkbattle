import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { isSaseokApp } from './nativeApp';
import { loungeCallId } from './loungeScheduledCall';

/**
 * A scheduled call in the Android app (2026-12-03): the app's own code rings (android/.../IncomingCallActivity), and
 * when the member picks up, the page opens the character's room and puts the call through. An app built before this has
 * no such plugin, and a browser has none either.
 */
type AnsweredCall = { ring?: string; room?: string };
const plugin = registerPlugin<{
  status: () => Promise<{ fullScreen: boolean; notifications: boolean }>;
  openFullScreenSettings: () => Promise<void>;
  takePendingCall: () => Promise<AnsweredCall>;
  endCall: () => Promise<void>;
  addListener: (event: 'callAccepted', handler: () => void) => Promise<PluginListenerHandle>;
}>('IncomingCall');

export const canRing = () => isSaseokApp() && Capacitor.isPluginAvailable('IncomingCall');
export const incomingCallStatus = () => plugin.status();
export const openFullScreenSettings = () => plugin.openFullScreenSettings();
/** The call is over: the app goes behind the lock screen again if the phone was locked when it rang. */
export const incomingCallEnded = () => { if (canRing()) void plugin.endCall().catch(() => undefined); };

export const incomingLoungeRing = (room: string | undefined, search: string) => {
  const ring = new URLSearchParams(search).get('ring');
  return /^lounge-[a-f0-9-]{36}$/.test(room ?? '') && loungeCallId(ring) ? ring : undefined;
};

let listening = false;
export async function listenForIncomingCalls(openCall: (room: string, ring: string, receivedAt: number) => void) {
  if (!canRing() || listening) return;
  listening = true;
  const open = async () => {
    const receivedAt = Date.now();
    const call = await plugin.takePendingCall();
    if (call.room && /^lounge-[a-f0-9-]{36}$/.test(call.room) && loungeCallId(call.ring)) openCall(call.room, call.ring, receivedAt);
  };
  try {
    await plugin.addListener('callAccepted', () => void open().catch(() => incomingCallEnded()));
    // The app was started by 받기: the call is already waiting.
    await open();
  } catch (error) { console.warn('[call] incoming calls not watched', error instanceof Error ? error.message : error); }
}
