import { useCallback, useEffect, useRef, useState } from 'react';
import { createLocalAudioTrack, DisconnectReason, LocalAudioTrack, Room, RoomEvent, Track } from 'livekit-client';
import { supabase } from './supabase';
import { createLoungeHostOutput, isMobileDevice, Pcm16Decoder, PcmAudioQueue, readLoungeStream } from './loungeStream';
import { LoungeApiError, loungeConnectionError, requestLoungeVoiceToken } from './loungeApi';
import { loungeRecording, loungeSpeechPauseMs } from './lounge';
import { loadLoungeAvatar, safeLoungeAvatarUrl } from './loungeAvatar';
import { createLoungeTranscriptionQueue } from './loungeTranscription';
import { isSaseokApp } from './nativeApp';
import { setCallSpeaker } from './appCall';

export type VoiceParticipant = { id: string; name: string; muted: boolean; avatarIndex?: number; avatarUrl?: string };
// A person's sustained voice stops the AI. The device that plays the AI locally
// hears its own output, so it needs a louder voice than a remote listener.
export const loungeBargeIn = { remoteRms: 0.06, localPlaybackRms: 0.09, sustainMs: 400 };
// Speech is detected on the live microphone but recorded from a copy delayed by this much, so the
// recording keeps the first syllable spoken before the level crossed the threshold (and the start
// of a sentence that interrupted the AI). Without it the transcript often lost its first word.
export const loungeRecordingPreRollSeconds = 0.4;
const readAvatarUrl = (metadata?: string) => { try { return safeLoungeAvatarUrl(JSON.parse(metadata || '{}').loungeAvatarUrl); } catch { return undefined; } };
const readAvatar = (metadata?: string) => {
  try {
    const value = JSON.parse(metadata || '{}').loungeAvatar;
    return Number.isInteger(value) && value >= 0 && value < 6 ? value as number : undefined;
  } catch { return undefined; }
};
export function useLoungeAudio(roomId: string, hostId: string, onUtterance: (audio: Blob, turnId?: string) => Promise<void>, capacity = 4, floor?: { allowed: boolean; speakerId: string | null; turnId?: string }, restrictedIds: string[] = [], hostLoudness = 1) {
  const hostLoudnessRef = useRef(hostLoudness);
  const roomRef = useRef<Room | null>(null);
  const microphone = useRef<LocalAudioTrack | null>(null);
  const microphoneWanted = useRef(false);
  const pausedForPlayback = useRef(false);
  // The app routed this call to the loudspeaker (appCall.ts setCallSpeaker): the microphone stays open while the character speaks.
  const speakerCall = useRef(false);
  const duplicateKick = useRef(false);
  const [duplicateKicked, setDuplicateKicked] = useState(false);
  const audioContext = useRef<AudioContext | null>(null);
  const releaseMicAnalysis = useRef<(() => void) | null>(null);
  const outputContext = useRef<AudioContext | null>(null);
  const remotePlaybackBlocked = useRef(false);
  const speechActivity = useRef({ lastVoiceAt: 0, recording: false, voicedMs: 0 });
  const floorRef = useRef(floor);
  const restrictedRef = useRef(new Set(restrictedIds));
  const draining = useRef(false);
  const remoteMicrophones = useRef(new Map<HTMLMediaElement, string>());
  const remoteHostAudio = useRef(new Set<HTMLMediaElement>());
  const recorder = useRef<MediaRecorder | null>(null);
  const frame = useRef(0);
  const elements = useRef(new Set<HTMLMediaElement>());
  const subscribedAudio = useRef(new Map<Track, HTMLMediaElement>());
  const callback = useRef(onUtterance);
  const transcriptionQueue = useRef(createLoungeTranscriptionQueue());
  const pendingTranscriptions = useRef(0);
  const hostIdRef = useRef(hostId);
  const aiSpeakingRef = useRef(false);
  const pending = useRef(false);
  const version = useRef(0);
  const playback = useRef<{ finish: () => void } | null>(null);
  // Why the AI's voice stopped, set by whoever stops it and logged when it ends; 'end' means it was read to the end.
  const stopCause = useRef<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [audioReady, setAudioReady] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [hostText, setHostText] = useState('');
  const [participants, setParticipants] = useState<VoiceParticipant[]>([]);
  const [speakers, setSpeakers] = useState<string[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { callback.current = onUtterance; hostIdRef.current = hostId; hostLoudnessRef.current = hostLoudness; }, [onUtterance, hostId, hostLoudness]);
  const floorAllowed = floor?.allowed, floorSpeaker = floor?.speakerId, floorTurn = floor?.turnId;
  const restrictedKey = [...restrictedIds].sort().join(',');
  useEffect(() => {
    floorRef.current = floorAllowed === undefined ? undefined : { allowed: floorAllowed, speakerId: floorSpeaker ?? null, turnId: floorTurn };
    restrictedRef.current = new Set(restrictedKey ? restrictedKey.split(',') : []);
    const track = microphone.current;
    if (track) void (floorAllowed === false || restrictedRef.current.has(roomRef.current?.localParticipant.identity ?? '') ? track.mute() : track.unmute());
    for (const [element, owner] of remoteMicrophones.current) element.muted = restrictedRef.current.has(owner) || (!remoteHostAudio.current.has(element) && floorAllowed !== undefined && owner !== floorSpeaker);
  }, [floorAllowed, floorSpeaker, floorTurn, restrictedKey]);

  const flushUtterance = useCallback(async () => {
    draining.current = true;
    const recording = recorder.current;
    try {
      if (recording?.state === 'recording') {
        const stopped = new Promise<void>(resolve => recording.addEventListener('stop', () => resolve(), { once: true }));
        recorder.current = null; recording.stop(); await stopped;
      }
      speechActivity.current.recording = false;
      await transcriptionQueue.current.flush();
    } finally { draining.current = false; }
  }, []);

  const stopHost = useCallback((cause = 'replaced') => { if (playback.current) stopCause.current = cause; playback.current?.finish(); }, []);
  const releaseMicrophone = useCallback((keepIndicator = false) => {
    cancelAnimationFrame(frame.current);
    if (recorder.current?.state === 'recording') recorder.current.stop();
    recorder.current = null;
    releaseMicAnalysis.current?.(); releaseMicAnalysis.current = null;
    speechActivity.current.recording = false;
    const track = microphone.current; microphone.current = null;
    if (track) { void roomRef.current?.localParticipant.unpublishTrack(track); track.stop(); }
    if (audioContext.current !== outputContext.current) void audioContext.current?.close(); audioContext.current = null;
    if (!keepIndicator) setMicOn(false);
    if (!keepIndicator && speakerCall.current) { speakerCall.current = false; void setCallSpeaker(false); }
  }, []);
  const stopMicrophone = useCallback(() => { microphoneWanted.current = false; releaseMicrophone(); }, [releaseMicrophone]);

  const disconnect = useCallback(() => {
    version.current += 1;
    // The room is let go before the microphone: unpublishing it renegotiates with a connection that is closing
    // ("could not createOffer with closed peer connection"), and disconnecting stops the track anyway.
    const current = roomRef.current; roomRef.current = null;
    stopHost('disconnect'); stopMicrophone();
    void current?.disconnect();
    void outputContext.current?.close(); outputContext.current = null;
    elements.current.forEach(element => element.remove()); elements.current.clear();
    subscribedAudio.current.clear();
    remoteMicrophones.current.clear();
    remoteHostAudio.current.clear();
    aiSpeakingRef.current = false;
    remotePlaybackBlocked.current = false;
    setConnected(false); setAudioReady(false); setAiSpeaking(false); setHostText(''); setParticipants([]); setSpeakers([]);
  }, [stopHost, stopMicrophone]);

  const enableAudio = useCallback(() => {
    const context = outputContext.current;
    if (!context) return;
    // Run resume synchronously when this is invoked by a permission fallback button.
    const room = roomRef.current;
    // Both playback paths must succeed. A resumed Web Audio context must not
    // hide a mobile autoplay failure on a remote participant's audio element.
    void Promise.allSettled([context.resume(), room?.startAudio()]).then(results => {
      if (outputContext.current !== context || roomRef.current !== room) return;
      // The app's web view lets a page play without a tap (Capacitor turns the gesture rule off), so there a running
      // context is a ready one: LiveKit's own flag can lag behind it, which left the 소리 켜기 button up and the microphone off.
      remotePlaybackBlocked.current = isSaseokApp() ? context.state !== 'running' : results.some(result => result.status === 'rejected') || room?.canPlaybackAudio === false;
      setAudioReady(context.state === 'running' && !remotePlaybackBlocked.current);
    });
  }, []);

  // Until the sound is ready the page asks again by itself (twice a second, for 20 seconds), so nobody has to press
  // 소리 켜기: the first resume can come before the context is allowed to run.
  useEffect(() => {
    if (!connected || audioReady) return;
    let tries = 0;
    const timer = window.setInterval(() => { tries += 1; if (tries > 40) window.clearInterval(timer); else enableAudio(); }, 500);
    return () => window.clearInterval(timer);
  }, [connected, audioReady, enableAudio]);

  const connect = useCallback(async () => {
    if (pending.current || roomRef.current) return;
    duplicateKick.current = false; setDuplicateKicked(false);
    pending.current = true; const generation = version.current;
    setConnecting(true); setError('');
    try {
      const credentials = await requestLoungeVoiceToken(roomId);
      if (generation !== version.current) return;
      const room = new Room({ adaptiveStream: true }); roomRef.current = room;
      // Match TTS PCM to avoid independently resampling every network packet.
      let context: AudioContext;
      // Phones keep their own output rate: a fixed rate on a context that also reads the microphone can leave iOS Safari with silence.
      try { context = isMobileDevice() ? new AudioContext() : new AudioContext({ sampleRate: 24_000 }); } catch { context = new AudioContext(); }
      outputContext.current = context;
      context.onstatechange = () => { if (outputContext.current === context) setAudioReady(context.state === 'running' && !remotePlaybackBlocked.current); };
      const sync = () => setParticipants([room.localParticipant, ...room.remoteParticipants.values()].map(participant => ({ id: participant.identity, name: participant.name || '친구', muted: !participant.isMicrophoneEnabled, avatarIndex: readAvatar(participant.metadata), avatarUrl: readAvatarUrl(participant.metadata) })));
      room.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
        if (track.kind !== Track.Kind.Audio) return;
        // Repeated subscription notifications must not create a second playback path.
        if (subscribedAudio.current.has(track)) return;
        const element = track.attach(); elements.current.add(element);
        subscribedAudio.current.set(track, element);
        // The AI voice is the 'ai-host' track. In a space whoever currently drives the AI sends it, so the name, not the sender, identifies it.
        const isHostAudio = publication.trackName === 'ai-host' || (participant.identity === hostIdRef.current && publication.source !== Track.Source.Microphone);
        element.volume = 1;
        element.setAttribute('playsinline', '');
        remoteMicrophones.current.set(element, participant.identity);
        if (isHostAudio) remoteHostAudio.current.add(element);
        element.muted = restrictedRef.current.has(participant.identity) || (!isHostAudio && Boolean(floorRef.current && floorRef.current.speakerId !== participant.identity));
        document.body.appendChild(element);
      });
      room.on(RoomEvent.TrackUnsubscribed, track => {
        subscribedAudio.current.delete(track);
        track.detach().forEach(element => { elements.current.delete(element); remoteMicrophones.current.delete(element); remoteHostAudio.current.delete(element); element.remove(); });
      });
      room.on(RoomEvent.ParticipantConnected, sync); room.on(RoomEvent.ParticipantDisconnected, sync);
      room.on(RoomEvent.ParticipantMetadataChanged, sync);
      room.on(RoomEvent.ParticipantDisconnected, participant => { if (participant.identity === hostIdRef.current) { aiSpeakingRef.current = false; setAiSpeaking(false); } });
      room.on(RoomEvent.TrackMuted, sync); room.on(RoomEvent.TrackUnmuted, sync);
      room.on(RoomEvent.LocalTrackPublished, sync); room.on(RoomEvent.LocalTrackUnpublished, sync);
      room.on(RoomEvent.AudioPlaybackStatusChanged, permitted => {
        if (roomRef.current !== room) return;
        remotePlaybackBlocked.current = isSaseokApp() ? context.state !== 'running' : !permitted;
        setAudioReady((isSaseokApp() || Boolean(permitted)) && context.state === 'running');
      });
      room.on(RoomEvent.ActiveSpeakersChanged, active => setSpeakers(active.map(participant => participant.identity)));
      room.on(RoomEvent.DataReceived, (payload, participant) => {
        let data;
        try { data = JSON.parse(new TextDecoder().decode(payload)); } catch { return; /* Ignore other room packets. */ }
        // A participant started talking over the AI: the broadcasting device stops it.
        if (data?.type === 'lounge-barge-in') { if (participant && !restrictedRef.current.has(participant.identity)) { if (playback.current) stopCause.current = 'remote-barge-in'; playback.current?.finish(); } return; }
        if (participant?.identity !== hostIdRef.current) return;
        if (data?.type === 'lounge-ai') { aiSpeakingRef.current = Boolean(data.speaking); setAiSpeaking(Boolean(data.speaking)); if (typeof data.text === 'string') setHostText(data.text.slice(0, 600)); }
      });
      room.on(RoomEvent.Reconnecting, () => { console.warn('[Lounge voice] reconnecting'); stopHost('reconnecting'); releaseMicrophone(); setConnected(false); });
      room.on(RoomEvent.Reconnected, () => { setConnected(true); sync(); });
      room.on(RoomEvent.Disconnected, reason => {
        if (roomRef.current !== room) return;
        console.warn('[Lounge voice] disconnected', { reason: DisconnectReason[reason ?? 0] ?? reason });
        // The same account joined from another window or device, which makes the voice server drop this connection.
        // Joining straight back would drop that one in turn and the two would keep knocking each other out.
        if (reason === DisconnectReason.DUPLICATE_IDENTITY) {
          disconnect(); microphoneWanted.current = false; duplicateKick.current = true; setDuplicateKicked(true);
          setError('같은 계정이 다른 창이나 기기에서 접속해서 이 창의 음성 연결을 끊었어요. 한 계정은 한 곳에서만 쓸 수 있어요. 두 사람이 대화하려면 서로 다른 계정으로 접속해 주세요.');
          return;
        }
        const resumeMicrophone = microphoneWanted.current;
        disconnect(); microphoneWanted.current = resumeMicrophone;
      });
      await room.connect(credentials.url, credentials.token);
      if (generation !== version.current) { await room.disconnect(); return; }
      setConnected(true); sync(); enableAudio();
      void (async () => {
        const { data: profile } = await supabase.from('users').select('lounge_avatar_path').eq('id', room.localParticipant.identity).single();
        const { loungeAvatarUrl } = await loadLoungeAvatar(profile?.lounge_avatar_path);
        if (generation !== version.current || roomRef.current !== room) return;
        const saved = localStorage.getItem(`lounge-avatar:${room.localParticipant.identity}`);
        const avatar = saved === null ? undefined : readAvatar(JSON.stringify({ loungeAvatar: Number(saved) }));
        if (loungeAvatarUrl || avatar !== undefined) await room.localParticipant.setMetadata(JSON.stringify({ ...JSON.parse(room.localParticipant.metadata || '{}'), loungeAvatar: avatar, loungeAvatarUrl }));
      })().catch(() => { /* The avatar can be loaded on the next connection. */ });
    } catch (err) {
      if (generation !== version.current) return;
      const resumeMicrophone = microphoneWanted.current;
      disconnect(); microphoneWanted.current = resumeMicrophone;
      const failure = loungeConnectionError(err, '음성 서버'); setError(failure instanceof Error ? failure.message : '음성 연결에 실패했어요.');
    }
    finally { pending.current = false; setConnecting(false); }
  }, [roomId, disconnect, stopHost, releaseMicrophone, enableAudio]);

  const startMicrophone = useCallback(async () => {
    if (microphone.current || !roomRef.current || !connected || pending.current || restrictedRef.current.has(roomRef.current.localParticipant.identity)) return;
    pending.current = true;
    microphoneWanted.current = true;
    const room = roomRef.current;
    try {
      const track = await createLocalAudioTrack({ echoCancellation: true, noiseSuppression: true, autoGainControl: true });
      if (room !== roomRef.current) { track.stop(); return; }
      microphone.current = track;
      if (floorRef.current?.allowed === false) await track.mute();
      await room.localParticipant.publishTrack(track, { source: Track.Source.Microphone });
      if (roomRef.current !== room || microphone.current !== track) { void room.localParticipant.unpublishTrack(track); track.stop(); return; }
      const context = outputContext.current;
      if (!context) throw new Error('음성 연결을 다시 확인해 주세요.');
      audioContext.current = context; enableAudio();
      // Level detection reads zeros while the context is suspended, which looks like a dead microphone on a phone.
      await context.resume().catch(() => {});
      // A one-to-one call in the app goes on the loudspeaker and keeps this microphone open, so a voice can cut the character off.
      if (capacity === 1 && isSaseokApp() && !speakerCall.current) {
        speakerCall.current = await setCallSpeaker(true);
        if (roomRef.current !== room || microphone.current !== track) return;
      }
      if (roomRef.current !== room || microphone.current !== track) return;
      // On a phone the context may need a moment to start running: wait up to three seconds before asking for a tap.
      for (let waited = 0; context.state !== 'running' && waited < 6; waited += 1) { await new Promise(resolve => window.setTimeout(resolve, 500)); await context.resume().catch(() => {}); }
      if (roomRef.current !== room || microphone.current !== track) return;
      if (context.state !== 'running') throw new Error('소리 켜기를 눌러 마이크를 사용해 주세요.');
      const stream = new MediaStream([track.mediaStreamTrack]);
      const input = context.createMediaStreamSource(stream); const analyser = context.createAnalyser(); analyser.fftSize = 1024; input.connect(analyser);
      const delay = context.createDelay(1); delay.delayTime.value = loungeRecordingPreRollSeconds;
      const delayed = context.createMediaStreamDestination(); delayed.channelCount = 1;
      input.connect(delay); delay.connect(delayed);
      releaseMicAnalysis.current = () => { input.disconnect(); analyser.disconnect(); delay.disconnect(); delayed.stream.getTracks().forEach(item => item.stop()); };
      const values = new Float32Array(analyser.fftSize);
      // Phone microphones with noise suppression deliver a quieter signal than a desktop one.
      const voiceRms = isMobileDevice() ? 0.01 : 0.018;
      let started = 0, lastVoice = 0, lastFrame = performance.now(), bargeMs = 0;
      const interruptHost = (level: number, threshold: number) => {
        // Record this person right away; the AI audio stops locally or on the broadcasting device.
        aiSpeakingRef.current = false;
        console.warn('[Lounge voice] barge-in', { rms: Number(level.toFixed(3)), threshold, local: Boolean(playback.current) });
        if (playback.current) { stopCause.current = 'barge-in'; playback.current.finish(); return; }
        void room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({ type: 'lounge-barge-in' })), { reliable: true }).catch(() => {});
      };
      let utterance: { voicedFrames: number } | null = null;
      let queued = 0;
      const format = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(type => MediaRecorder.isTypeSupported(type));
      if (!format) throw new Error('이 브라우저는 자동 음성 전사를 지원하지 않아요. Chrome 또는 Safari에서 접속해 주세요.');
      const begin = (now: number) => {
        const turnId = floorRef.current?.turnId;
        const chunks: Blob[] = [];
        // A low speech bitrate keeps a clip small; the upload is a base64 JSON body with a hard size limit.
        const next = new MediaRecorder(delayed.stream, { mimeType: format, audioBitsPerSecond: loungeRecording.bitsPerSecond }); recorder.current = next;
        const speech = { voicedFrames: 0 }; utterance = speech; started = now;
        let bytes = 0;
        // The screen-refresh loop that normally ends a recording stops while the window is hidden or covered, which
        // let one recording grow without end. Data events keep coming, so they enforce the length limit as well.
        next.ondataavailable = event => {
          if (!event.data.size) return;
          chunks.push(event.data); bytes += event.data.size;
          if ((performance.now() - now > loungeRecording.maxMs || bytes > loungeRecording.maxBytes) && next.state === 'recording') {
            if (recorder.current === next) recorder.current = null;
            next.stop();
          }
        };
        next.onstop = () => {
          const blob = new Blob(chunks, { type: next.mimeType });
          if (microphone.current !== track || speech.voicedFrames < 12 || blob.size < 300 || blob.size > loungeRecording.maxBytes * 1.5 || queued >= 3) return;
          queued += 1;
          pendingTranscriptions.current += 1;
          void transcriptionQueue.current.enqueue(() => callback.current(blob, turnId), () => microphone.current === track)
            .catch(err => setError(err instanceof Error ? err.message : '음성 전사가 잠시 지연돼요.')).finally(() => { queued -= 1; pendingTranscriptions.current -= 1; });
        };
        next.start(1000);
      };
      const tick = () => {
        if (microphone.current !== track) return;
        const now = performance.now(); analyser.getFloatTimeDomainData(values);
        const rms = Math.sqrt(values.reduce((sum, sample) => sum + sample * sample, 0) / values.length);
        const mayTalk = !draining.current && !restrictedRef.current.has(room.localParticipant.identity) && floorRef.current?.allowed !== false;
        const elapsed = Math.min(100, now - lastFrame);
        if (aiSpeakingRef.current && mayTalk) {
          const threshold = playback.current ? loungeBargeIn.localPlaybackRms : loungeBargeIn.remoteRms;
          bargeMs = rms > threshold ? bargeMs + elapsed : Math.max(0, bargeMs - elapsed);
          if (bargeMs >= loungeBargeIn.sustainMs) { bargeMs = 0; interruptHost(rms, threshold); }
        } else bargeMs = 0;
        if (rms > voiceRms && mayTalk && !aiSpeakingRef.current) {
          speechActivity.current.voicedMs += elapsed;
          lastVoice = now;
          speechActivity.current.lastVoiceAt = Date.now();
          if (!recorder.current) begin(now);
          if (utterance) utterance.voicedFrames += 1;
        }
        lastFrame = now;
        // AI speech no longer cuts a person off mid-sentence; their pause ends the recording.
        if (recorder.current && (now - lastVoice > loungeSpeechPauseMs(capacity) || now - started > loungeRecording.maxMs || floorRef.current?.allowed === false || restrictedRef.current.has(room.localParticipant.identity))) {
          recorder.current.stop(); recorder.current = null;
        }
        speechActivity.current.recording = Boolean(recorder.current);
        frame.current = requestAnimationFrame(tick);
      };
      setMicOn(true); setError(''); tick();
    } catch (err) {
      stopMicrophone();
      // The browser's own messages are English ("Requested device not found"); say what to do instead.
      const reasons: Record<string, string> = {
        NotAllowedError: '마이크 권한이 꺼져 있어요. 브라우저에서 허용하거나 글로 이야기해 주세요.',
        NotFoundError: '마이크를 찾지 못했어요. 마이크나 헤드셋이 연결돼 있고 컴퓨터의 소리 입력 장치로 잡혀 있는지 확인하거나 글로 이야기해 주세요.',
        NotReadableError: '마이크를 쓸 수 없어요. 다른 앱이 마이크를 쓰고 있는지 확인하거나 글로 이야기해 주세요.',
      };
      setError(err instanceof Error ? reasons[err.name] ?? err.message : '마이크 권한을 확인해 주세요.');
    }
    finally { pending.current = false; }
  }, [connected, stopMicrophone, enableAudio, capacity]);
  // A phone that has the microphone open plays everything in 'call' mode: far quieter than media, and no
  // volume setting or gain raises it. So the microphone is let go while the AI speaks and reopened afterwards.
  // The recording is paused during the AI's speech anyway; only interrupting the AI by voice is lost on a phone.
  // A call the app put on the loudspeaker (speakerCall) keeps it: there the voice can cut the character off.
  const pauseMicrophoneForPlayback = useCallback(() => {
    if (!isMobileDevice() || !microphone.current || speakerCall.current) return;
    pausedForPlayback.current = true; releaseMicrophone(true);
  }, [releaseMicrophone]);
  const resumeMicrophoneAfterPlayback = useCallback(async () => {
    if (!pausedForPlayback.current) return;
    pausedForPlayback.current = false;
    for (let wait = 0; wait < 10 && pending.current; wait++) await new Promise(resolve => setTimeout(resolve, 100));
    if (microphoneWanted.current && roomRef.current && !microphone.current) await startMicrophone();
  }, [startMicrophone]);
  useEffect(() => {
    if (!connected || !microphoneWanted.current) return;
    const timer = setTimeout(() => { void startMicrophone(); }, 0);
    return () => clearTimeout(timer);
  }, [connected, startMicrophone]);

  const playHost = useCallback(async (base64: string) => {
    const room = roomRef.current; if (!room) return;
    stopHost();
    const context = outputContext.current;
    if (!context || context.state !== 'running') throw new Error('소리 켜기를 눌러 사회자 음성을 들어 주세요.');
    pauseMicrophoneForPlayback();
    try {
      await context.resume();
      const binary = atob(base64); const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
      const buffer = await context.decodeAudioData(bytes.buffer);
      if (roomRef.current !== room) return;
      const destination = context.createMediaStreamDestination();
      const source = context.createBufferSource(); source.buffer = buffer;
      const output = createLoungeHostOutput(context, [context.destination, destination], hostLoudnessRef.current);
      source.connect(output.input);
      const track = new LocalAudioTrack(destination.stream.getAudioTracks()[0]);
      try { await room.localParticipant.publishTrack(track, { name: 'ai-host', source: Track.Source.Unknown }); }
      catch (err) { source.disconnect(); output.disconnect(); track.stop(); throw err; }
      if (roomRef.current !== room) { source.disconnect(); output.disconnect(); track.stop(); return; }
      await new Promise<void>(resolve => {
        let finished = false;
        const announce = (speaking: boolean) => { void room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({ type: 'lounge-ai', speaking })), { reliable: true }).catch(() => {}); };
        const finish = () => {
          if (finished) return; finished = true;
          source.onended = null; try { source.stop(); } catch { /* May already be stopped. */ }
          source.disconnect(); output.disconnect();
          announce(false); aiSpeakingRef.current = false; setAiSpeaking(false);
          void room.localParticipant.unpublishTrack(track); track.stop(); playback.current = null; resolve();
        };
        playback.current = { finish };
        source.onended = finish; aiSpeakingRef.current = true; setAiSpeaking(true); announce(true); source.start();
      });
    } catch (err) { setError(err instanceof Error ? err.message : '사회자 음성을 재생하지 못했어요.'); }
    finally { void resumeMicrophoneAfterPlayback(); }
  }, [stopHost, pauseMicrophoneForPlayback, resumeMicrophoneAfterPlayback]);

  const playHostStream = useCallback(async (stream: ReadableStream<Uint8Array>, onFirstAudio: () => void, onTimings: (timings: Record<string, number>) => void, canStart: () => boolean, canWait?: () => boolean) => {
    const room = roomRef.current;
    if (!room) { await stream.cancel(); return; }
    stopHost();
    const context = outputContext.current;
    if (!context) { await stream.cancel(); throw new LoungeApiError('소리 켜기를 눌러 사회자 음성을 들어 주세요.', 'lounge_audio_not_ready'); }
    const destination = context.createMediaStreamDestination();
    const track = new LocalAudioTrack(destination.stream.getAudioTracks()[0]);
    const output = createLoungeHostOutput(context, [context.destination, destination], hostLoudnessRef.current);
    const queue = new PcmAudioQueue(context, [output.input]);
    const pcm = new Pcm16Decoder();
    const cancelRead = new AbortController();
    let stopped = false, first = true, lit = false;
    const playStarted = performance.now();
    let currentText = '';
    const announce = (speaking: boolean) => { void room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({ type: 'lounge-ai', speaking, ...(speaking && currentText ? { text: currentText } : {}) })), { reliable: true }).catch(() => {}); };
    const finish = () => {
      if (stopped) return; stopped = true;
      console.info('[Lounge voice] AI speech ended', { cause: stopCause.current ?? 'end', playedMs: Math.round(performance.now() - playStarted) });
      stopCause.current = null;
      cancelRead.abort();
      queue.stop(); output.disconnect(); announce(false); aiSpeakingRef.current = false; setAiSpeaking(false);
      void room.localParticipant.unpublishTrack(track).catch(() => {}); track.stop();
      // The reader owns a lock while consuming; cancelling the stream aborts fetch via the caller.
      if (!stream.locked) void stream.cancel().catch(() => {});
      if (playback.current?.finish === finish) playback.current = null;
    };
    playback.current = { finish };
    let waitingSince: number | undefined;
    const awaitStart = async () => {
      while (!stopped && roomRef.current === room) {
        // A changed turn/ended room is a cancellation; temporary microphone
        // activity or an in-flight transcript is only a short postponement.
        if (canWait && !canWait()) return false;
        if (canStart()) return true;
        if (!canWait) return false;
        waitingSince ??= Date.now();
        if (Date.now() - waitingSince >= 8000) throw new LoungeApiError('참가자의 발언이 이어져 사회자 음성을 재생하지 않았어요. 사회자의 글은 대화 기록에서 확인할 수 있어요.', 'lounge_audio_deferred');
        await new Promise(resolve => setTimeout(resolve, 50));
      }
      return false;
    };
    pauseMicrophoneForPlayback();
    try {
      await context.resume();
      if (context.state !== 'running') throw new LoungeApiError('소리 켜기를 눌러 사회자 음성을 들어 주세요.', 'lounge_audio_not_ready');
      await room.localParticipant.publishTrack(track, { name: 'ai-host', source: Track.Source.Unknown });
      if (stopped || roomRef.current !== room) return;
      let streamError: unknown;
      try {
        for await (const event of readLoungeStream(stream, cancelRead.signal)) {
          if (stopped || roomRef.current !== room) break;
          if (event.type === 'host') { currentText = event.text.slice(0, 600); setHostText(currentText); onTimings(event.timings); }
          if (event.type === 'audio') {
            if (first && !await awaitStart()) return;
            const binary = atob(event.audio);
            const samples = pcm.decode(Uint8Array.from(binary, character => character.charCodeAt(0)));
            const scheduled = queue.push(samples);
            // The portrait lights up with the first audio, not after the ~0.4 s start-up buffer has filled.
            if (first && !lit) { lit = true; aiSpeakingRef.current = true; setAiSpeaking(true); announce(true); }
            if (scheduled && first) { first = false; onFirstAudio(); }
          }
        }
        if (!stopped) pcm.finish();
      } catch (err) { streamError = err; }
      if (!stopped) {
        if (first && !await awaitStart()) return;
        if (queue.finish() && first) {
          first = false; if (!lit) { lit = true; aiSpeakingRef.current = true; setAiSpeaking(true); announce(true); }
          onFirstAudio();
        }
        // A late network error must not discard audio already scheduled ahead
        // of the playhead. Explicit stop/disconnect still cancels immediately.
        if (!first) await queue.drain();
        if (!stopped && streamError) throw streamError;
        if (!stopped && first) throw new LoungeApiError('사회자 음성이 비어 있어요. 글로 대화를 이어갈게요.', 'lounge_invalid_audio');
      }
    } catch (err) { if (!stopped) { stopCause.current ??= `error:${err instanceof Error ? err.name : 'unknown'}`; throw err; } }
    finally { finish(); void resumeMicrophoneAfterPlayback(); }
  }, [stopHost, pauseMicrophoneForPlayback, resumeMicrophoneAfterPlayback]);

  useEffect(() => () => { disconnect(); }, [disconnect, roomId]);
  const getSpeechActivity = useCallback(() => ({ ...speechActivity.current, transcribing: pendingTranscriptions.current > 0 }), []);
  const chooseAvatar = useCallback(async (index: number) => {
    const room = roomRef.current;
    if (!room || !Number.isInteger(index) || index < 0 || index >= 6) return;
    const metadata = (() => { try { return JSON.parse(room.localParticipant.metadata || '{}'); } catch { return {}; } })();
    await room.localParticipant.setMetadata(JSON.stringify({ ...metadata, loungeAvatar: index, loungeAvatarUrl: undefined }));
    try { localStorage.setItem(`lounge-avatar:${room.localParticipant.identity}`, String(index)); } catch { /* Session selection still works without storage. */ }
  }, []);

  // AI audio is published by the human room owner's participant. It must not
  // light up that person's seat as if they were speaking into their microphone.
  const humanSpeakers = aiSpeaking ? speakers.filter(id => id !== hostId) : speakers;
  return { connected, connecting, micOn, audioReady, aiSpeaking, hostText, participants, speakers: humanSpeakers.filter(id => !restrictedIds.includes(id)), error, duplicateKicked, connect, enableAudio, disconnect, startMicrophone, stopMicrophone, flushUtterance, playHost, playHostStream, stopHost, getSpeechActivity, chooseAvatar };
}
