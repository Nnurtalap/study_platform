'use client';

import { useEffect } from 'react';
import type { TestAssignment } from '@/api/tests';
import { TextLink } from '@/components/auth/AuthUI';
import { useRecentIds } from '@/hooks/useRecentIds';
import { formatDate, Notice } from '../ui';

// Расписка о назначении: номер нужен, чтобы вернуться к проверке ответов,
// поэтому он сразу попадает в индекс недавних назначений этого браузера.
export default function AssignmentResultNotice({
  assignment,
  onAgain,
  againLabel,
}: {
  assignment: TestAssignment;
  onAgain: () => void;
  againLabel: string;
}) {
  const { remember } = useRecentIds('assignments');

  useEffect(() => {
    remember(assignment.id);
  }, [assignment.id, remember]);

  const due = assignment.due_date && formatDate(assignment.due_date);

  return (
    <div className="space-y-6">
      <Notice mark="ink">
        <span>
          Назначение № {assignment.id} создано
          {assignment.group_id !== null ? ' для группы' : ' для студента'}
          {due && `, срок — ${due}`}.
        </span>
        <TextLink href={`/assignments/${assignment.id}`}>Проверить ответы →</TextLink>
      </Notice>
      <p className="max-w-xl text-sm leading-relaxed text-ink-soft">
        Тест появился у студентов в их кабинете. Ответы и итоги по назначению открываются
        в разделе «Проверка».
      </p>
      <button
        type="button"
        onClick={onAgain}
        className="cursor-pointer font-medium text-ink decoration-signal decoration-2 underline-offset-[6px] outline-none hover:underline focus-visible:underline"
      >
        {againLabel}
      </button>
    </div>
  );
}
