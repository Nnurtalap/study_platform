'use client';

import { useState } from 'react';
import { assignTestToOrganizationGroup } from '@/api/organizations';
import { getTest, type TestAssignment } from '@/api/tests';
import { FormError } from '@/components/auth/AuthUI';
import { MONO_LABEL } from '@/components/ui/styles';
import { useMutation } from '@/hooks/useMutation';
import { useQuery } from '@/hooks/useQuery';
import { useRecentIds } from '@/hooks/useRecentIds';
import { ActionButton, Field, Select } from '../form';
import AssignmentResultNotice from '../teacher/AssignmentResultNotice';

const MANUAL = 'manual';

async function loadTests(ids: number[]) {
  const results = await Promise.allSettled(ids.map(getTest));
  return results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
}

export default function OrganizationAssignForm({
  organizationId,
  groupId,
  hasStudents,
}: {
  organizationId: number;
  groupId: number;
  hasStudents: boolean;
}) {
  const { ids } = useRecentIds('tests');
  const recent = useQuery(`tests:${ids.join(',')}`, () => loadTests(ids));

  const [picked, setPicked] = useState('');
  const [manualId, setManualId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [assignment, setAssignment] = useState<TestAssignment | null>(null);
  const assign = useMutation(assignTestToOrganizationGroup);

  const options = recent.data ?? [];
  const testId = picked === MANUAL ? Number(manualId) : Number(picked);
  const isValid = Number.isInteger(testId) && testId > 0;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid) return;

    const result = await assign.run(organizationId, groupId, testId, dueDate || undefined);
    if (result) setAssignment(result);
  }

  if (assignment) {
    return (
      <AssignmentResultNotice
        assignment={assignment}
        onAgain={() => {
          setAssignment(null);
          assign.reset();
        }}
        againLabel="Назначить ещё один тест →"
      />
    );
  }

  // Бэкенд отклоняет назначение на группу без активных студентов
  if (!hasStudents) {
    return (
      <p className="max-w-xl text-sm leading-relaxed text-ink-soft">
        В группе нет студентов — назначить тест пока нельзя. Добавьте хотя бы одного.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-9">
      <Select
        index="01"
        label="Тест"
        required
        value={picked}
        onChange={(event) => setPicked(event.target.value)}
        hint={
          <p className={`${MONO_LABEL} text-ink-soft`}>
            Тест должен быть создан вами и содержать хотя бы одно задание
          </p>
        }
      >
        {options.map((test) => (
          <option key={test.id} value={test.id}>
            {test.title} · № {test.id}
          </option>
        ))}
        <option value={MANUAL}>Другой — ввести номер</option>
      </Select>

      {picked === MANUAL && (
        <Field
          index="02"
          label="Номер теста"
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          required
          placeholder="например 7"
          value={manualId}
          onChange={(event) => setManualId(event.target.value)}
        />
      )}

      <Field
        index={picked === MANUAL ? '03' : '02'}
        label="Срок сдачи"
        type="datetime-local"
        value={dueDate}
        onChange={(event) => setDueDate(event.target.value)}
        hint={
          <p className={`${MONO_LABEL} text-ink-soft`}>
            Необязательно — без срока тест бессрочный
          </p>
        }
      />

      {assign.error && <FormError>{assign.error}</FormError>}

      <ActionButton
        label="Назначить группе"
        loadingLabel="Назначаем"
        isLoading={assign.isLoading}
        disabled={!isValid}
      />
    </form>
  );
}
