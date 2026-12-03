import { Briefcase, Feather, GraduationCap, Handshake, MapPin, Newspaper, Palette, type LucideIcon } from 'lucide-react';
import { getLoungeCharacter, koreanObject, koreanWith } from '../lib/loungeCharacters';
import { isLoungeTravelCompanion, loungeClasses, loungeClassOf, loungeClassTrip, loungeTravelTrips } from '../lib/loungeClass';
import { loungeTutorOf, loungeTutors } from '../lib/loungeLesson';
import { loungeTrainerOf, loungeTrainers } from '../lib/loungeTraining';
import { loungeClassLabel } from './LoungeClass';

/**
 * What a character offers besides the stories (2026-12-01, by the owner): an English lesson, a training or a class. Its way in
 * is a button next to 대화 시작하기, and what it is about is one short card under the stories (it was a card of its own with
 * its own button, three bullets and a footnote, and the page said the same things over). A travel companion's trip is in
 * its story, so it has only the card.
 */
export type LoungePracticeOffer = { key: string; short: string; title: string; Icon: LucideIcon; points: readonly string[]; note: string; scenario?: string };

export function loungePracticeOffers(characterId: string): LoungePracticeOffer[] {
  const name = getLoungeCharacter(characterId)?.name ?? '';
  const offers: LoungePracticeOffer[] = [];
  const tutor = loungeTutorOf(characterId);
  if (tutor) offers.push({ key: 'lesson', short: '내 영어 다듬기', title: `${name}의 내 영어 다듬기`, Icon: GraduationCap, scenario: loungeTutors[tutor].lesson, note: '이야기와 따로, 영어에만 집중해요.', points: [
    tutor === 'teachertutor' ? '콩글리시 대신 원어민이 평소에 쓰는 자연스러운 일상 표현으로 다듬어 줘요.' : '회의·협상·발표에 어울리는 격식과 품위 있는 원어민 표현으로 다듬어 줘요.',
    '다듬은 문장은 내 입으로 제대로 말할 때까지 다시 말해 봐요.',
    '내 상황과 배우고 싶은 표현도 넣고, 다른 날 다시 물어 내 것이 됐는지 확인해요. 전화로도, 채팅으로도.',
  ] });
  const trainer = loungeTrainerOf(characterId);
  if (trainer) {
    const negotiation = loungeTrainers[trainer].kind === 'negotiation';
    offers.push(negotiation
      ? { key: 'training', short: '협상 훈련', title: `${name}의 실전 협상 훈련`, Icon: Handshake, scenario: loungeTrainers[trainer].scenario, note: '이야기와 따로, 실전 연습에만 집중해요.', points: [
        `중고차·연봉·전세·견적 같은 상황을 고르면 ${name}이 상대편을 맡아요.`,
        '상대의 한계선과 숨은 사정은 끝나야 공개되고, 내가 가져온 몫을 숫자로 보여 줘요.',
        '잘한 수와 놓친 수를 복기해요. 전화로도, 채팅으로도.',
      ] }
      : { key: 'training', short: '면접 훈련', title: `${name}의 실전 압박 면접`, Icon: Briefcase, scenario: loungeTrainers[trainer].scenario, note: '이야기와 따로, 실전 연습에만 집중해요.', points: [
        '직무와 경력을 넣으면 그에 맞는 실제 면접 질문을 만들어요.',
        '답이 막연하면 꼬리 질문으로 파고들고, 압박 단계는 직접 골라요.',
        '끝나면 질문별 점수와 가장 약했던 답의 더 나은 버전을 알려 줘요.',
      ] });
  }
  if (isLoungeTravelCompanion(characterId)) {
    const trip = loungeTravelTrips[loungeClassTrip(characterId)];
    offers.push({ key: 'travel', short: '여행', title: `${koreanWith(name)} 함께하는 ${loungeClassLabel('travel', loungeClassTrip(characterId))}`, Icon: MapPin, points: trip.points,
      note: `대화 중 입력창 위 '${trip.board}'에서 ${koreanObject(trip.stop)} 골라 함께 걸어요. 대화와 관계가 그대로 이어져요.` });
    return offers;
  }
  const id = loungeClassOf(characterId);
  if (id) {
    const entry = loungeClasses[id];
    const Icon = entry.kind === 'travel' ? MapPin : entry.kind === 'art' ? Palette : entry.kind === 'logical' ? Newspaper : Feather;
    const points = entry.kind === 'travel' ? loungeTravelTrips[loungeClassTrip(id)].points
      : entry.kind === 'art' ? ['인상주의부터 팝아트, 한국 추상까지 대표 작가의 작품을 골라요.', '작품마다 시대와 배경, 보는 법을 보여 줘요.', `${name}이 먼저 무엇이 보이는지 묻고, 함께 해석해요.`]
      : entry.kind === 'logical' ? ['주장 한 문장, 근거 세 개, 칼럼 첫 문단 같은 과제를 골라 써요.', '주장·근거·반론·구조를 매긴 첨삭 카드가 붙어요.', '기자의 눈으로 고칠 곳과 다시 쓴 예를 받아요.']
      : ['오감 묘사, 보내지 않을 편지 같은 과제를 골라 써요.', '감각·절제·리듬·여운을 매긴 첨삭 카드가 붙어요.', '편집자의 눈으로 살아 있는 문장과 덜어 낼 곳을 짚어 줘요.'];
    offers.push({ key: 'class', short: `${entry.label} 클래스`, title: `${name}의 ${entry.label} 클래스`, Icon, scenario: entry.scenario, points, note: '이야기와 따로, 배움에만 집중해요.' });
  }
  return offers;
}
