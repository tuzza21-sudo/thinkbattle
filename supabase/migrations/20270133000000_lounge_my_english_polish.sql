-- (2026-12-03, by the owner) The English lesson is "내 영어 다듬기": the member's words are put the way a native would say
-- them and said again until they come out. The two lesson cards say so; rooms already open keep their own copy.
BEGIN;

UPDATE public.lounge_scenarios SET title = '내 영어 다듬기', updated_at = now(),
  hook = '콩글리시 대신 원어민의 일상 표현으로. 차유진이 내 말을 다듬어 주고, 제대로 말할 때까지 함께해요.',
  prologue = replace(prologue, '고치는 건 제 일이니까.', '고치는 건 제 일이니까. 어색한 말은 원어민이 평소에 쓰는 말로 다듬어 줄게요. 다듬은 문장은 직접 한 번 말해 보고 가요.')
WHERE id = 'teachertutor-lesson' AND position('직접 한 번 말해 보고 가요' IN prologue) = 0;

UPDATE public.lounge_scenarios SET title = '내 영어 다듬기', updated_at = now(),
  hook = '내 말을 격식과 품위 있는 원어민 표현으로. 문정우가 다듬어 주고, 제 것이 될 때까지 함께해요.',
  prologue = replace(prologue, '말은 그쪽이 하고요.', '말은 그쪽이 하고요. 어색한 데는 그 자리에 어울리는 표현으로 다듬어 드릴 테니, 다듬은 문장도 직접 말해 보세요.')
WHERE id = 'interpretertutor-lesson' AND position('다듬은 문장도 직접 말해 보세요' IN prologue) = 0;

COMMIT;
