import { useEffect, useState } from 'react';
import { listLoungeScenarios } from './loungeApi';
import type { LoungeScenarioRow } from './loungeScenarios';

/** The stories of a character, loaded once for the page (the stories under its "대화 시작하기"); null while loading. */
export function useLoungeScenarios(characterId: string, enabled = true) {
  const [scenarios, setScenarios] = useState<{ id: string; rows: LoungeScenarioRow[] } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void listLoungeScenarios(characterId).then(rows => { if (!cancelled) setScenarios({ id: characterId, rows }); });
    return () => { cancelled = true; };
  }, [characterId, enabled]);
  return enabled && scenarios?.id === characterId ? scenarios.rows : null;
}
