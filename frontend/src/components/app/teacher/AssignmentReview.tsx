'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ApiError } from '@/api/config';
import {
  gradeSubmission,
  listAssignmentAnswers,
  listAssignmentResults,
  type StudentAnswer,
  type StudentAssignmentResult,
} from '@/api/grading';
import { getTask, type Task } from '@/api/library';
import { FormError, TextLink } from '@/components/auth/AuthUI';
import { MONO_LABEL } from '@/components/ui/styles';
import { useMutation } from '@/hooks/useMutation';
import { useQuery } from '@/hooks/useQuery';
import { useRecentIds } from '@/hooks/useRecentIds';
import { ActionButton, Field, Textarea } from '../form';
import {
  Empty,
  Eyebrow,
  formatDate,
  PageTitle,
  plural,
  ProgressBar,
  RetryNotice,
  Section,
  SkeletonRows,
  Stats,
  Tag,
} from '../ui';
import { loadMany } from './recent';

type Loaded = {
  results: StudentAssignmentResult[];
  answers: StudentAnswer[];
  tasks: Task[];
};

// Ответы приходят без названий заданий, а назначение не отдаёт test_id —
// догружаем только задания, на которые есть ответы; не загрузившиеся остаются под номером.
async function loadReview(id: number): Promise<Loaded> {
  const [results, answers] = await Promise.all([
    listAssignmentResults(id),
    listAssignmentAnswers(id),
  ]);
  const taskIds = [...new Set(answers.map((answer) => answer.task_id))];
  const entries = await loadMany(taskIds, getTask);
  const tasks = entries.flatMap((entry) => (entry.data ? [entry.data] : []));

  return { results, answers, tasks };
}

export default function AssignmentReview({ id }: { id: number | null }) {
  const { data, error, isLoading, reload } = useQuery(
    id === null ? null : `assignment-review:${id}`,
    () => loadReview(id!),
  );
  const { remember } = useRecentIds('assignments');

  // Открытие по номеру наполняет индекс: назначение существует и создано вами
  useEffect(() => {
    if (data && id !== null) remember(id);
  }, [data, id, remember]);

  const isNotFound = id === null || (error instanceof ApiError && error.status === 404);

  return (
    <div className="auth-enter space-y-12">
      <Link
        href="/assignments"
        className="group inline-flex items-baseline gap-2 text-sm font-medium outline-none hover:text-signal-deep focus-visible:text-signal-deep"
      >
        <span aria-hidden className="transition-transform duration-500 ease-swiss group-hover:-translate-x-1">
          ←
        </span>
        Все назначения
      </Link>

      {isNotFound ? (
        <Empty title="Назначение не найдено">
          Возможно, номер неверен или тест назначил другой преподаватель.{' '}
          <TextLink href="/assignments">Ко всем назначениям →</TextLink>
        </Empty>
      ) : error && !data ? (
        <RetryNotice error={error} onRetry={reload} />
      ) : isLoading && !data ? (
        <SkeletonRows rows={3} />
      ) : data ? (
        <Content id={id!} data={data} refreshError={error} onRefresh={reload} />
      ) : null}
    </div>
  );
}

function Content({
  id,
  data,
  refreshError,
  onRefresh,
}: {
  id: number;
  data: Loaded;
  refreshError: unknown;
  onRefresh: () => void;
}) {
  const { results, answers, tasks } = data;
  const byTask = new Map(tasks.map((task) => [task.id, task]));

  const totalTasks = results[0]?.total_tasks ?? 0;
  const maxPoints = results[0]?.max_points ?? 0;
  const gradedCount = answers.filter((answer) => answer.grade !== null).length;
  const fullyGraded = results.filter((result) => result.is_fully_graded).length;

  // Ответы группируем по студенту: проверять удобнее одного за другим
  const students = [...new Set(answers.map((answer) => answer.student_id))].sort((a, b) => a - b);
  const resultByStudent = new Map(results.map((result) => [result.student_id, result]));

  return (
    <>
      {refreshError ? <RetryNotice error={refreshError} onRetry={onRefresh} /> : null}

      <header>
        <Eyebrow>Проверка / назначение № {id}</Eyebrow>
        <PageTitle>Ответы студентов</PageTitle>
        <p className={`mt-5 text-ink-soft ${MONO_LABEL}`}>
          {totalTasks} {plural(totalTasks, 'задание', 'задания', 'заданий')} ·{' '}
          {maxPoints} {plural(maxPoints, 'балл', 'балла', 'баллов')} максимум
        </p>
      </header>

      <Stats
        items={[
          { label: 'Студентов', value: results.length },
          { label: 'Ответов', value: answers.length },
          { label: 'Оценено', value: gradedCount },
          { label: 'Проверено полностью', value: fullyGraded },
        ]}
      />

      <Section index="01" title="Итоги" aside={String(results.length).padStart(2, '0')}>
        {results.length === 0 ? (
          <Empty title="Назначение ни на кого не распространяется">
            У назначения нет студентов — возможно, состав группы изменился.
          </Empty>
        ) : (
          <ul>
            {results.map((result) => (
              <li
                key={result.student_id}
                className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 border-b border-ink/15 py-4 sm:grid-cols-[1fr_12rem_auto]"
              >
                <div className="min-w-0">
                  <p className="font-medium">Студент № {result.student_id}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1">
                    {result.is_fully_graded ? (
                      <Tag mark="ink">Проверено</Tag>
                    ) : result.submitted_tasks === 0 ? (
                      <Tag mark="soft">Нет ответов</Tag>
                    ) : (
                      <Tag mark="ochre">
                        Оценено {result.graded_tasks} из {result.total_tasks}
                      </Tag>
                    )}
                    <span className={`text-ink-soft ${MONO_LABEL}`}>
                      отправлено {result.submitted_tasks} из {result.total_tasks}
                    </span>
                  </div>
                </div>

                <div className="hidden items-center gap-3 sm:flex">
                  <ProgressBar value={result.graded_tasks} total={result.total_tasks} />
                </div>

                <p className="text-right text-3xl font-semibold tracking-[-0.04em] tabular-nums">
                  {result.earned_points}
                  <span className="text-xl text-ink-soft">/{result.max_points}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section index="02" title="Ответы" aside={String(answers.length).padStart(2, '0')}>
        {answers.length === 0 ? (
          <Empty title="Ответов пока нет">
            Студенты ещё ничего не отправили — страницу можно обновить позже.
          </Empty>
        ) : (
          <div className="space-y-14">
            {students.map((studentId) => (
              <div key={studentId}>
                <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-ink/15 pb-3">
                  <h3 className="text-xl font-medium tracking-tight">Студент № {studentId}</h3>
                  {resultByStudent.has(studentId) && (
                    <span className={`tabular-nums text-ink-soft ${MONO_LABEL}`}>
                      {resultByStudent.get(studentId)!.earned_points} /{' '}
                      {resultByStudent.get(studentId)!.max_points}
                    </span>
                  )}
                </div>

                <ul>
                  {answers
                    .filter((answer) => answer.student_id === studentId)
                    .map((answer) => (
                      <AnswerRow
                        key={answer.id}
                        answer={answer}
                        task={byTask.get(answer.task_id)}
                        maxPoints={maxPoints}
                        onGraded={onRefresh}
                      />
                    ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}

function AnswerRow({
  answer,
  task,
  maxPoints,
  onGraded,
}: {
  answer: StudentAnswer;
  task: Task | undefined;
  maxPoints: number;
  onGraded: () => void;
}) {
  const [isOpen, setIsOpen] = useState(answer.grade === null);
  const graded = answer.grade && formatDate(answer.grade.graded_at);

  return (
    <li className="border-b border-ink/15 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="min-w-0 font-medium">{task ? task.title : `Задание № ${answer.task_id}`}</p>
        <div className="flex shrink-0 items-baseline gap-5">
          {answer.grade ? (
            <>
              <Tag mark="ink">Оценено{graded ? ` · ${graded}` : ''}</Tag>
              <span className="text-2xl font-semibold tabular-nums">{answer.grade.score}</span>
            </>
          ) : (
            <Tag mark="ochre">Ждёт оценки</Tag>
          )}
        </div>
      </div>

      {task && (
        <p className="mt-2 max-w-3xl text-sm leading-relaxed whitespace-pre-line text-ink-soft">
          {task.body}
        </p>
      )}

      <div className="mt-4 border-l-2 border-ink/15 pl-5">
        <p className={`text-ink-soft ${MONO_LABEL}`}>Ответ студента</p>
        <p className="mt-2 max-w-3xl leading-relaxed whitespace-pre-line">{answer.answer_text}</p>

        {task && (
          <>
            <p className={`mt-4 text-ink-soft ${MONO_LABEL}`}>Эталон</p>
            <p className="mt-2 max-w-3xl leading-relaxed whitespace-pre-line text-ink-soft">
              {task.correct_answer}
            </p>
          </>
        )}

        {answer.grade?.feedback && (
          <>
            <p className={`mt-4 text-ink-soft ${MONO_LABEL}`}>Комментарий</p>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed whitespace-pre-line">
              {answer.grade.feedback}
            </p>
          </>
        )}
      </div>

      <div className="mt-5">
        {isOpen ? (
          <GradeForm
            answer={answer}
            maxPoints={maxPoints}
            onGraded={() => {
              setIsOpen(false);
              onGraded();
            }}
            onCancel={answer.grade ? () => setIsOpen(false) : undefined}
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="cursor-pointer text-sm font-medium text-ink decoration-signal decoration-2 underline-offset-[6px] outline-none hover:underline focus-visible:underline"
          >
            Изменить оценку →
          </button>
        )}
      </div>
    </li>
  );
}

function GradeForm({
  answer,
  maxPoints,
  onGraded,
  onCancel,
}: {
  answer: StudentAnswer;
  maxPoints: number;
  onGraded: () => void;
  onCancel?: () => void;
}) {
  const [score, setScore] = useState(answer.grade ? String(answer.grade.score) : '');
  const [feedback, setFeedback] = useState(answer.grade?.feedback ?? '');
  const grade = useMutation(gradeSubmission);

  const value = Number(score);
  const isValid = score !== '' && Number.isInteger(value) && value >= 0;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid) return;

    const result = await grade.run(answer.id, value, feedback);
    if (result) onGraded();
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-6">
      <Field
        index="01"
        label="Балл"
        type="number"
        min={0}
        step={1}
        inputMode="numeric"
        required
        value={score}
        onChange={(event) => setScore(event.target.value)}
        hint={
          <p className={`${MONO_LABEL} text-ink-soft`}>
            Не больше баллов, заданных этому заданию в тесте
            {maxPoints > 0 ? ` (за весь тест — ${maxPoints})` : ''}
          </p>
        }
      />

      <Textarea
        index="02"
        label="Комментарий"
        rows={2}
        maxLength={5000}
        placeholder="Что стоит исправить — увидит студент"
        value={feedback}
        onChange={(event) => setFeedback(event.target.value)}
      />

      {grade.error && <FormError>{grade.error}</FormError>}

      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <ActionButton
          label={answer.grade ? 'Сохранить оценку' : 'Поставить оценку'}
          loadingLabel="Сохраняем"
          isLoading={grade.isLoading}
          disabled={!isValid}
        />
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer text-sm font-medium text-ink-soft outline-none hover:text-ink focus-visible:text-ink"
          >
            Отмена
          </button>
        )}
      </div>
    </form>
  );
}
