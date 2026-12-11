import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { isSaseokApp } from './nativeApp';
import { loungeCallId } from './loungeScheduledCall';

/**
 * A scheduled call in the Android app (2026-12-03): the app's own code rings (android/.../IncomingCallActivity), and
 * when the member picks up, the page opens the character's room and puts the call through. An app built before this has
 * no such plugin, and a browser has none either.
 *
 * 2026-12-12: answering could leave the member on their last chat (e.g. 아사쿠라 마오) when the Capacitor
 * `callAccepted` event fired before the JS listener was attached, or when SPA `navigate` did not stick on resume.
 * Pending ring/room is now durable on the native side; the page retries takePendingCall and falls back to a hard
 * location assign so `?ring=` always reaches LoungeRoomPage + LiveKit connect.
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

const callReceivedAtKey = 'saseok-call-received-at';
export const rememberCallReceivedAt = (at: number) => {
  try { sessionStorage.setItem(callReceivedAtKey, String(at)); } catch { /* session only */ }
};
export const readCallReceivedAt = () => {
  try {
    const value = Number(sessionStorage.getItem(callReceivedAtKey));
    return Number.isFinite(value) && value > 0 ? value : undefined;
  } catch { return undefined; }
};

const isCallRoom = (room: string | undefined, ring: string | undefined): ring is string =>
  Boolean(room && /^lounge-[a-f0-9-]{36}$/.test(room) && loungeCallId(ring));

let listening = false;
let openedRing = '';

export async function listenForIncomingCalls(openCall: (room: string, ring: string, receivedAt: number) => void) {
  if (!canRing() || listening) return;
  listening = true;

  const deliver = (room: string, ring: string, receivedAt: number) => {
    if (openedRing === ring) return;
    openedRing = ring;
    rememberCallReceivedAt(receivedAt);
    openCall(room, ring, receivedAt);
    // If SPA navigation loses the race with a restored WebView route (last chat), force the accept URL.
    window.setTimeout(() => {
      const here = `${window.location.pathname}${window.location.search}`;
      if (!here.includes(`ring=${ring}`)) window.location.assign(`/lounge/${room}?ring=${ring}`);
    }, 500);
  };

  const open = async () => {
    const receivedAt = Date.now();
    const call = await plugin.takePendingCall();
    if (isCallRoom(call.room, call.ring)) deliver(call.room!, call.ring, receivedAt);
  };

  const fromEvent = (event: Event) => {
    const detail = (event as CustomEvent<{ room?: string; ring?: string }>).detail;
    if (isCallRoom(detail?.room, detail?.ring)) deliver(detail.room!, detail.ring, Date.now());
  };

  try {
    window.addEventListener('saseok-incoming-call', fromEvent);
    await plugin.addListener('callAccepted', () => void open().catch(() => incomingCallEnded()));
    // Cold start / late bridge: poll a few times, and again whenever the app comes to the foreground.
    await open();
    for (const ms of [200, 800, 2000]) window.setTimeout(() => void open().catch(() => undefined), ms);
    const { App } = await import('@capacitor/app');
    await App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) void open().catch(() => undefined);
    });
  } catch (error) { console.warn('[call] incoming calls not watched', error instanceof Error ? error.message : error); }
}
