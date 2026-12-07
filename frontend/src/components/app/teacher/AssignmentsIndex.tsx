'use client';

import { listAssignmentResults, type StudentAssignmentResult } from '@/api/grading';
import { MONO_LABEL } from '@/components/ui/styles';
import { useQuery } from '@/hooks/useQuery';
import { useRecentIds } from '@/hooks/useRecentIds';
import {
  Empty,
  Eyebrow,
  Notice,
  PageTitle,
  plural,
  RetryNotice,
  Section,
  SkeletonRows,
} from '../ui';
import { DeadRow, loadMany, OpenByIdForm, RecentRow, StorageNotice, type RecentEntry } from './recent';

export default function AssignmentsIndex() {
  const { ids, forget, isPersistent } = useRecentIds('assignments');
  const { data, error, isLoading, reload } = useQuery<RecentEntry<StudentAssignmentResult[]>[]>(
    `assignments:${ids.join(',')}`,
    () => loadMany(ids, (id) => listAssignmentResults(id)),
  );

  const entries = data ?? [];

  return (
    <div className="auth-enter space-y-14">
      <header>
        <Eyebrow>05 / Проверка</Eyebrow>
        <PageTitle>
          Назначения<span className="text-signal">.</span>
        </PageTitle>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft">
          Назначение — выданный тест с его ответами и оценками. Балл ставится по каждому ответу,
          итоги считаются по всему тесту.
        </p>
      </header>

      {!isPersistent && <StorageNotice />}

      <Section
        index="01"
        title="Ваши назначения"
        aside={ids.length > 0 ? 'в этом браузере' : undefined}
      >
        {error && !data ? (
          <RetryNotice error={error} onRetry={reload} />
        ) : ids.length === 0 ? (
          <Empty title="Назначений пока нет">
            Назначьте тест группе или студенту — номер назначения запомнится в этом браузере.
          </Empty>
        ) : isLoading && !data ? (
          <SkeletonRows rows={2} />
        ) : (
          <ul>
            {entries.map((entry) =>
              entry.data ? (
                <AssignmentRow key={entry.id} id={entry.id} results={entry.data} />
              ) : (
                <DeadRow
                  key={entry.id}
                  id={entry.id}
                  error={entry.error}
                  onForget={() => forget(entry.id)}
                />
              ),
            )}
          </ul>
        )}
      </Section>

      <Section index="02" title="Открыть по номеру">
        <p className={`mb-6 text-ink-soft ${MONO_LABEL}`}>
          Если тест назначен в другом браузере
        </p>
        <OpenByIdForm label="Номер назначения" hrefPrefix="/assignments" />
      </Section>

      <Notice mark="soft">
        Список назначений хранится только в этом браузере: у API нет эндпоинта, который вернул бы
        все ваши назначения. Сами ответы и оценки живут на сервере.
      </Notice>
    </div>
  );
}

function AssignmentRow({ id, results }: { id: number; results: StudentAssignmentResult[] }) {
  const students = results.length;
  const checked = results.filter((result) => result.is_fully_graded).length;
  const earned = results.reduce((sum, result) => sum + result.earned_points, 0);
  const max = results.reduce((sum, result) => sum + result.max_points, 0);

  return (
    <RecentRow href={`/assignments/${id}`} title={`Назначение № ${id}`} aside={`${earned} / ${max}`}>
      {students === 0
        ? 'Без студентов'
        : `${students} ${plural(students, 'студент', 'студента', 'студентов')} · проверено полностью ${checked}`}
    </RecentRow>
  );
}
