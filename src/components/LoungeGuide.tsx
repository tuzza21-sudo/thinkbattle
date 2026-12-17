import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookMarked, BookOpen, Briefcase, Check, Feather, GraduationCap, Handshake, Info, Lightbulb, Phone, Target } from 'lucide-react';
import { loungeGuideCards } from '../lib/loungeGuideContent';
import { callPositioning } from '../lib/seoPositioning';
import './LoungeGuide.css';

/**
 * 이용 가이드 (rewritten 2026-11-26, by the owner; 2026-12-17 it opens with the characters who call): how to use 사석 — the
 * calls first, then starting a training, the English lessons and their learning board, the negotiation and the pressure
 * interview, the conversation classes (writing, the Italian culture trip, art history), and the rest. The cards' text is
 * in loungeGuideContent.ts (the static page for search reads it too); this file adds the icons.
 */
const icons: Record<string, ComponentType<{ size?: number; 'aria-hidden'?: boolean }>> = {
  call: Phone, start: Target, english: GraduationCap, board: BookMarked, negotiation: Handshake, interview: Briefcase, class: Feather, etc: Info,
};
const cards = loungeGuideCards.map(card => ({ ...card, icon: icons[card.id] ?? Info }));

export function LoungeGuide() {
  return <main className="lounge-guide">
    <header className="lounge-guide-hero">
      <span className="lounge-guide-kicker"><BookOpen size={14} aria-hidden="true" /> USER GUIDE</span>
      <h1>사석 이용 가이드: 전화 걸어 주는 캐릭터와 연습하는 법</h1>
      <p>{callPositioning.lead} {callPositioning.scope} {callPositioning.practice} 카드 여덟 장으로 쓰는 법을 정리했어요.</p>
      <nav className="lounge-guide-index" aria-label="가이드 목차">
        {cards.map((card, index) => <a key={card.id} href={`#guide-${card.id}`}><b>{index + 1}</b>{card.nav}</a>)}
      </nav>
    </header>
    <div className="lounge-guide-grid">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return <article key={card.id} id={`guide-${card.id}`} className="lounge-guide-card" aria-labelledby={`guide-${card.id}-title`}>
          <header>
            <span className="lounge-guide-no">{String(index + 1).padStart(2, '0')}</span>
            <span className="lounge-guide-icon"><Icon size={22} aria-hidden={true} /></span>
          </header>
          <h2 id={`guide-${card.id}-title`}>{card.title}</h2>
          <p className="lounge-guide-hook">{card.hook}</p>
          <ul>{card.points.map(point => <li key={point}><Check size={15} aria-hidden="true" /><span>{point}</span></li>)}</ul>
          <p className="lounge-guide-tip"><Lightbulb size={15} aria-hidden="true" /><span>{card.tip}</span></p>
        </article>;
      })}
    </div>
    <footer className="lounge-guide-end">
      <h2>자, 오늘은 무엇을 연습해 볼까요?</h2>
      <p>처음 말이 막혀도 괜찮아요. 막히는 지점을 찾는 게 연습의 시작이에요.</p>
      <div>
        <Link to="/" className="lounge-guide-cta primary">실전 훈련 시작하기 <ArrowRight size={16} aria-hidden="true" /></Link>
        <Link to="/lounge/pricing" className="lounge-guide-cta">요금제·결제 안내</Link>
      </div>
    </footer>
  </main>;
}
