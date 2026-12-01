import { useCallback, useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { UserCog, X } from 'lucide-react';
import { listLoungeChats, listMyLoungePersonas, setLoungeRoomPersona } from '../lib/loungeApi';
import type { LoungeMemberPersonaRow } from '../lib/loungePersonas';
import { loadLoungePersonaPreference, saveLoungePersonaPreference } from '../lib/loungePersonaPreference';
import { supabase } from '../lib/supabase';
import { koreanWith } from '../lib/loungeCharacters';
import { LoungePersonaManager } from './LoungePersonaManager';
import './LoungePersonaPicker.css';

const errorText = (error: unknown) => error instanceof Error ? error.message : '잠시 연결이 어려워요. 다시 시도해 주세요.';
/** What a room has chosen: an empty value for the default, 'none', or a persona id. */
const chosenOf = (value: unknown) => {
  const room = value && typeof value === 'object' ? value as Record<string, unknown> : null;
  return room?.none === true ? 'none' : typeof room?.id === 'string' ? room.id : '';
};

/**
 * On a character's page (2026-11-18, by the owner): who the member is in the conversations with this character. The default persona (the star) is used
 * until one is picked. Since 2026-11-20 the same sheet makes, edits and deletes personas (the manager of the profile, with a way to tap one to use it),
 * so there is no second page to go to. Since 2026-12-02 (by the owner) the persona is set before a conversation starts and never changed during one:
 * the pick goes to a conversation with the character that has not started yet and to the ones opened next, never to one already under way.
 */
export function LoungePersonaPicker({ characterId, characterName }: { characterId: string; characterName: string }) {
  const [open, setOpen] = useState(false);
  const [personas, setPersonas] = useState<LoungeMemberPersonaRow[] | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null);
  /** The persona of a conversation with the character that is already under way: it stays as it began. */
  const [ongoing, setOngoing] = useState<string | null>(null);
  const [value, setValue] = useState(() => loadLoungePersonaPreference(characterId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const titleId = useId();
  useEffect(() => {
    let cancelled = false;
    void Promise.all([listMyLoungePersonas().catch(() => [] as LoungeMemberPersonaRow[]), listLoungeChats().catch(() => [])]).then(async ([list, chats]) => {
      const chat = chats.find(item => item.character_id === characterId);
      let chosen = loadLoungePersonaPreference(characterId);
      let underWay: string | null = null;
      if (chat) {
        const { data } = await supabase.from('voice_lounge_rooms').select('member_persona').eq('id', chat.room_id).maybeSingle();
        const inRoom = data ? chosenOf((data as { member_persona?: unknown }).member_persona) : '';
        // A conversation with something said in it keeps its persona; the pick here is for the next one.
        if (chat.last_text) underWay = inRoom; else if (data) chosen = inRoom;
      }
      if (cancelled) return;
      setPersonas(list); setRoomId(chat && !chat.last_text ? chat.room_id : null); setOngoing(underWay); setValue(chosen);
    });
    return () => { cancelled = true; };
  }, [characterId]);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy]);
  const choose = async (next: string) => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      if (roomId) await setLoungeRoomPersona(roomId, next && next !== 'none' ? next : null, next === 'none');
      saveLoungePersonaPreference(characterId, next);
      setValue(next);
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  };
  const onList = useCallback((list: LoungeMemberPersonaRow[]) => setPersonas(list), []);
  const titleOf = (chosen: string) => chosen === 'none' ? '쓰지 않음' : (personas?.find(persona => persona.id === chosen) ?? (chosen === '' ? personas?.find(persona => persona.is_default) : undefined))?.title ?? '기본';
  const label = titleOf(value);
  const note = ongoing !== null
    ? `지금 이어지는 ${koreanWith(characterName)} 대화는 시작할 때 정한 '${titleOf(ongoing)}'(으)로 계속돼요. 여기서 고르면 새로 시작하는 대화부터 써요.`
    : `${koreanWith(characterName)} 대화를 시작할 때 이 페르소나로 시작해요. 대화 중에는 바꿀 수 없어요.`;
  return <>
    <button type="button" className="lounge-persona-pick-button" onClick={() => setOpen(true)} title={`${koreanWith(characterName)} 대화할 때의 나(페르소나)를 골라요`}>
      <UserCog size={18} aria-hidden="true" /><span><i>페르소나</i><b>{label}</b></span>
    </button>
    {open && createPortal(<>
      <div className="lounge-persona-pick-backdrop" onClick={() => { if (!busy) setOpen(false); }} />
      <section className="lounge-persona-pick-sheet lounge-account-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header><b id={titleId}>{koreanWith(characterName)} 대화할 때의 나</b><button type="button" onClick={() => setOpen(false)} disabled={busy} aria-label="닫기"><X size={18} /></button></header>
        <p className="lounge-persona-pick-note">{note}</p>
        <LoungePersonaManager choice={{ value, busy, onChoose: next => void choose(next) }} onList={onList} />
        {error && <p className="lounge-persona-pick-error" role="alert">{error}</p>}
      </section>
    </>, document.body)}
  </>;
}
