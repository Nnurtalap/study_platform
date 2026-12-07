'use client';

import { useState } from 'react';
import {
  createOrganizationGroup,
  type OrganizationMember,
  type OrganizationRole,
} from '@/api/organizations';
import { FormError } from '@/components/auth/AuthUI';
import { MONO_LABEL } from '@/components/ui/styles';
import { useMutation } from '@/hooks/useMutation';
import { ActionButton, Field, Select } from '../form';
import { canManage, ROLE_LABELS } from './roles';

const MANUAL = 'manual';

export default function GroupForm({
  organizationId,
  role,
  currentUserId,
  teacherOptions,
  onCreated,
}: {
  organizationId: number;
  role: OrganizationRole;
  currentUserId: number;
  // null — состав организации недоступен этой роли
  teacherOptions: OrganizationMember[] | null;
  onCreated: () => void;
}) {
  const [name, setName] = useState('');
  const [picked, setPicked] = useState('');
  const [manualId, setManualId] = useState('');
  const create = useMutation(createOrganizationGroup);

  // Преподаватель обязан указать себя: другой teacher_id бэкенд отклоняет (403)
  const isOwnGroupOnly = !canManage(role);
  const options = teacherOptions ?? [];

  const teacherId = isOwnGroupOnly
    ? currentUserId
    : picked === MANUAL
      ? Number(manualId)
      : Number(picked);

  const isValid = Boolean(name.trim()) && Number.isInteger(teacherId) && teacherId > 0;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid) return;

    const group = await create.run(organizationId, name.trim(), teacherId);
    if (!group) return;

    setName('');
    setPicked('');
    setManualId('');
    onCreated();
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-9">
      <Field
        index="01"
        label="Название группы"
        placeholder="10-А"
        required
        maxLength={150}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />

      {isOwnGroupOnly ? (
        <p className={`text-ink-soft ${MONO_LABEL}`}>
          Преподавателем группы станете вы — аккаунт № {currentUserId}
        </p>
      ) : (
        <>
          <Select
            index="02"
            label="Преподаватель"
            required
            value={picked}
            onChange={(event) => setPicked(event.target.value)}
            hint={
              <p className={`${MONO_LABEL} text-ink-soft`}>
                Должен быть активным участником организации
              </p>
            }
          >
            {options.map((member) => (
              <option key={member.id} value={member.user_id}>
                {member.email} · {ROLE_LABELS[member.role]} · № {member.user_id}
              </option>
            ))}
            <option value={MANUAL}>Другой — ввести номер</option>
          </Select>

          {picked === MANUAL && (
            <Field
              index="03"
              label="Номер аккаунта преподавателя"
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              required
              value={manualId}
              onChange={(event) => setManualId(event.target.value)}
            />
          )}
        </>
      )}

      {create.error && <FormError>{create.error}</FormError>}

      <ActionButton
        label="Создать группу"
        loadingLabel="Создаём"
        isLoading={create.isLoading}
        disabled={!isValid}
      />
    </form>
  );
}
