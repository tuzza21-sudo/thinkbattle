import { useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { AppUser } from '../types';
import { startLoungeScenario } from '../lib/loungeApi';
import type { LoungePracticeOffer } from './loungePracticeOffers';

const errorText = (error: unknown) => error instanceof Error ? error.message : '잠시 연결이 어려워요. 다시 시도해 주세요.';

/** The way into one offer, next to 대화 시작하기: a small "무료 체험" over its name, like the persona button beside it. */
export function LoungePracticeButton({ offer, user }: { offer: LoungePracticeOffer; user: AppUser | null }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!offer.scenario) return null;
  const start = async () => {
    if (!user || busy || !offer.scenario) return;
    setBusy(true); setError('');
    try { navigate(`/lounge/${await startLoungeScenario(offer.scenario, user.nickname)}`); }
    catch (err) { setError(errorText(err)); setBusy(false); }
  };
  const body = <>{busy ? <LoaderCircle size={17} className="lounge-spin" /> : <offer.Icon size={17} />}<span><small>무료 체험</small><b>{offer.short}</b></span></>;
  return user
    ? <><button type="button" className="lounge-practice-button" disabled={busy} onClick={() => void start()} aria-label={`${offer.title} 무료 체험 시작하기`}>{body}</button>{error && <p className="lounge-creator-notice error lounge-practice-error" role="alert">{error}</p>}</>
    : <Link to="/" className="lounge-practice-button" aria-label={`로그인하고 ${offer.title} 시작하기`}>{body}</Link>;
}

/** What each offer is, under the stories: its name, three short lines and one note. */
export function LoungePracticeNotes({ offers }: { offers: readonly LoungePracticeOffer[] }) {
  if (!offers.length) return null;
  return <>{offers.map(offer => <section key={offer.key} className="lounge-practice-note" aria-label={offer.title}>
    <header><offer.Icon size={16} /><b>{offer.title}</b><span>{offer.scenario ? '무료 체험' : '이야기 안에서'}</span></header>
    <ol>{offer.points.map(point => <li key={point}>{point}</li>)}</ol>
    <small>{offer.note}</small>
  </section>)}</>;
}
