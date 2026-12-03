import { useCallback, useEffect, useId, useState } from 'react';
import { LoaderCircle, PhoneCall, Trash2, X } from 'lucide-react';
import { canRing, incomingCallStatus, openFullScreenSettings } from '../lib/appIncomingCall';
import { pushState, pushToken, turnOnPush } from '../lib/appPush';
import { deleteLoungeCall, getLoungeCalls, markLoungeCallPhone, saveLoungeCall, testLoungeCall } from '../lib/loungeApi';
import { koreanWith } from '../lib/loungeCharacters';
import { loungeCallDayNames, loungeCallDayOrder, loungeCallDaysText, type LoungeCallSchedule } from '../lib/loungeScheduledCall';
import { isSaseokApp } from '../lib/nativeApp';
import './LoungeCallScheduleSheet.css';

const errorText = (error: unknown) => error instanceof Error ? error.message : '잠시 연결이 어려워요. 다시 시도해 주세요.';

/** Whether this device can ring: a browser cannot, an old app needs the new one, and the app needs its notifications on. */
type Device = 'web' | 'old' | 'off' | 'blocked' | 'quiet' | 'ready';

/** 대화 설정 › 예약 전화: the times this character calls, and what this phone still needs to ring. */
export function LoungeCallScheduleSheet({ characterId, name, onClose }: { characterId: string; name: string; onClose: () => void }) {
  const [items, setItems] = useState<LoungeCallSchedule[] | null>(null);
  const [time, setTime] = useState('08:00');
  const [days, setDays] = useState<number[]>([...loungeCallDayOrder]);
  const [device, setDevice] = useState<Device | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const titleId = useId();

  const load = useCallback(() => getLoungeCalls(characterId).then(result => setItems(result.items), err => { setItems([]); setNote(errorText(err)); }), [characterId]);
  const checkDevice = useCallback(async () => {
    if (!isSaseokApp()) { setDevice('web'); return; }
    if (!canRing()) { setDevice('old'); return; }
    const state = await pushState();
    if (state !== 'on') { setDevice(state === 'blocked' ? 'blocked' : 'off'); return; }
    // The saved token is another account's (or gone): turning the notifications on registers this phone again.
    if (!await markLoungeCallPhone(pushToken())) { setDevice('off'); return; }
    setDevice((await incomingCallStatus()).fullScreen ? 'ready' : 'quiet');
  }, []);
  useEffect(() => { void load(); }, [load]);
  // Checked again when the member comes back from the phone's settings.
  useEffect(() => {
    const check = () => { if (document.visibilityState === 'visible') void checkDevice().catch(err => setNote(errorText(err))); };
    check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [checkDevice]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const run = async (action: () => Promise<unknown>, done = '') => {
    setBusy(true); setNote('');
    try { await action(); setNote(done); }
    catch (err) { setNote(errorText(err)); }
    finally { setBusy(false); }
  };

  return <>
    <div className="lounge-background-backdrop" onClick={onClose} />
    <section className="lounge-background-sheet lounge-call-schedule" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <header><b id={titleId}>{koreanWith(name)} 예약 전화</b><button type="button" onClick={onClose} aria-label="닫기"><X size={18} /></button></header>
      <p className="lounge-background-note">정한 시간에 전화가 와요. 시간은 한국 시간이고, 통화한 시간은 이번 달 통화 시간에서 빠져요.</p>

      {device === 'web' && <p className="lounge-call-schedule-device">전화는 안드로이드 앱에서 받을 수 있어요.</p>}
      {device === 'old' && <p className="lounge-call-schedule-device">앱을 새 버전으로 업데이트하면 전화를 받을 수 있어요.</p>}
      {device === 'blocked' && <p className="lounge-call-schedule-device">알림이 꺼져 있어요. 휴대폰 설정 → 앱 → 사석에서 → 알림에서 켜 주세요.</p>}
      {device === 'off' && <p className="lounge-call-schedule-device">전화를 받으려면 알림을 켜야 해요.<button type="button" disabled={busy} onClick={() => void run(async () => { await turnOnPush(); await checkDevice(); })}>알림 켜기</button></p>}
      {device === 'quiet' && <p className="lounge-call-schedule-device">전체 화면 알림이 꺼져 있어, 잠금 화면에 전화 화면이 뜨지 않을 수 있어요.<button type="button" disabled={busy} onClick={() => void run(openFullScreenSettings)}>설정 열기</button></p>}

      {!items ? <LoaderCircle size={20} className="lounge-spin" /> : items.length > 0 && <ul className="lounge-call-schedule-list">
        {items.map(item => <li key={item.id}>
          <label>
            <input type="checkbox" checked={item.enabled} disabled={busy} onChange={event => void run(async () => { await saveLoungeCall(characterId, { ...item, enabled: event.target.checked }); await load(); })} />
            <b>{item.time}</b><span>{loungeCallDaysText(item.days)}</span>
          </label>
          <button type="button" aria-label={`${item.time} 예약 지우기`} disabled={busy} onClick={() => void run(async () => { await deleteLoungeCall(item.id); await load(); })}><Trash2 size={15} /></button>
        </li>)}
      </ul>}

      <form className="lounge-call-schedule-form" onSubmit={event => { event.preventDefault(); void run(async () => { await saveLoungeCall(characterId, { time, days, enabled: true }); await load(); }, '예약했어요.'); }}>
        <label><span>시간</span><input type="time" required value={time} onChange={event => setTime(event.target.value)} /></label>
        <div className="lounge-call-schedule-days" role="group" aria-label="요일">
          {loungeCallDayOrder.map(day => <button key={day} type="button" aria-pressed={days.includes(day)} onClick={() => setDays(value => value.includes(day) ? value.filter(item => item !== day) : [...value, day])}>{loungeCallDayNames[day]}</button>)}
        </div>
        <button type="submit" className="primary" disabled={busy || !days.length || !time}>예약 추가</button>
      </form>

      <button type="button" className="lounge-call-schedule-test" disabled={busy} onClick={() => void run(() => testLoungeCall(characterId), '곧 휴대폰이 울려요.')}><PhoneCall size={15} />지금 전화 걸어 보기</button>
      {note && <p className="lounge-background-note" role="status">{note}</p>}
    </section>
  </>;
}
