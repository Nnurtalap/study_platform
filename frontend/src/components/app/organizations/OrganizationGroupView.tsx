'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ApiError } from '@/api/config';
import {
  addStudentToOrganizationGroup,
  listMembers,
  listMyOrganizations,
  listOrganizationGroups,
  listOrganizationGroupStudents,
  removeStudentFromOrganizationGroup,
  type MyOrganization,
  type OrganizationGroup,
  type OrganizationMember,
  type OrganizationStudent,
} from '@/api/organizations';
import { FormError, TextLink } from '@/components/auth/AuthUI';
import { BUTTON_TEXT, MONO_LABEL } from '@/components/ui/styles';
import { useMutation } from '@/hooks/useMutation';
import { useQuery } from '@/hooks/useQuery';
import { ActionButton, Field, Select } from '../form';
import {
  Empty,
  Eyebrow,
  PageTitle,
  plural,
  RetryNotice,
  Section,
  SkeletonRows,
} from '../ui';
import OrganizationAssignForm from './OrganizationAssignForm';
import { canListMembers, canManageGroups } from './roles';

const MANUAL = 'manual';

type Loaded = {
  organization: MyOrganization;
  group: OrganizationGroup;
  students: OrganizationStudent[];
  // null — состав организации недоступен этой роли
  members: OrganizationMember[] | null;
};

// GET одной группы у бэкенда нет: берём её из списка групп организации.
// Преподаватель видит в этом списке только свои группы — чужая даст 404.
async function loadGroup(organizationId: number, groupId: number): Promise<Loaded> {
  const organizations = await listMyOrganizations();
  const organization = organizations.find((item) => item.id === organizationId);

  if (!organization) {
    throw new ApiError(404, 'Organization not found', 'Организация не найдена');
  }

  const groups = await listOrganizationGroups(organizationId);
  const group = groups.find((item) => item.id === groupId);

  if (!group) {
    throw new ApiError(404, 'Not Found', 'Группа не найдена');
  }

  const [students, members] = await Promise.all([
    listOrganizationGroupStudents(organizationId, groupId),
    canListMembers(organization.role) ? listMembers(organizationId) : Promise.resolve(null),
  ]);

  return { organization, group, students, members };
}

export default function OrganizationGroupView({
  organizationId,
  groupId,
}: {
  organizationId: number | null;
  groupId: number | null;
}) {
  const isValid = organizationId !== null && groupId !== null;
  const { data, error, isLoading, reload } = useQuery(
    isValid ? `organization:${organizationId}:group:${groupId}` : null,
    () => loadGroup(organizationId!, groupId!),
  );

  const isNotFound = !isValid || (error instanceof ApiError && error.status === 404);
  const backHref = organizationId === null ? '/organizations' : `/organizations/${organizationId}`;

  return (
    <div className="auth-enter space-y-12">
      <Link
        href={backHref}
        className="group inline-flex items-baseline gap-2 text-sm font-medium outline-none hover:text-signal-deep focus-visible:text-signal-deep"
      >
        <span aria-hidden className="transition-transform duration-500 ease-swiss group-hover:-translate-x-1">
          ←
        </span>
        К организации
      </Link>

      {isNotFound ? (
        <Empty title="Группа не найдена">
          Возможно, номер неверен или группа принадлежит другому преподавателю.{' '}
          <TextLink href="/organizations">Ко всем организациям →</TextLink>
        </Empty>
      ) : error && !data ? (
        <RetryNotice error={error} onRetry={reload} />
      ) : isLoading && !data ? (
        <SkeletonRows rows={3} />
      ) : data ? (
        <Content data={data} refreshError={error} onRefresh={reload} />
      ) : null}
    </div>
  );
}

function Content({
  data,
  refreshError,
  onRefresh,
}: {
  data: Loaded;
  refreshError: unknown;
  onRefresh: () => void;
}) {
  const { organization, group, students, members } = data;
  const mayManage = canManageGroups(organization.role);

  return (
    <>
      {refreshError ? <RetryNotice error={refreshError} onRetry={onRefresh} /> : null}

      <header>
        <Eyebrow>
          {organization.name} / группа № {group.id}
        </Eyebrow>
        <PageTitle>{group.name}</PageTitle>
        <p className={`mt-5 text-ink-soft ${MONO_LABEL}`}>
          {students.length} {plural(students.length, 'студент', 'студента', 'студентов')} ·
          преподаватель № {group.teacher_id}
        </p>
      </header>

      <div className="grid gap-14 lg:grid-cols-12 lg:gap-x-12">
        <div className="lg:col-span-7">
          <Section index="01" title="Состав" aside={String(students.length).padStart(2, '0')}>
            {students.length === 0 ? (
              <Empty title="В группе пока никого нет">
                {mayManage
                  ? 'Добавьте студента организации — справа.'
                  : 'Состав группы заполняет преподаватель или администратор.'}
              </Empty>
            ) : (
              <ul>
                {students.map((student) => (
                  <StudentRow
                    key={student.id}
                    organizationId={organization.id}
                    groupId={group.id}
                    student={student}
                    canRemove={mayManage}
                    onRemoved={onRefresh}
                  />
                ))}
              </ul>
            )}
          </Section>
        </div>

        {mayManage && (
          <div className="lg:col-span-5">
            <Section index="02" title="Добавить студента">
              <AddStudentForm
                organizationId={organization.id}
                groupId={group.id}
                members={members}
                enrolled={students}
                onAdded={onRefresh}
              />
            </Section>
          </div>
        )}
      </div>

      {mayManage && (
        <Section index="03" title="Назначить тест">
          <OrganizationAssignForm
            organizationId={organization.id}
            groupId={group.id}
            hasStudents={students.length > 0}
          />
        </Section>
      )}
    </>
  );
}

function StudentRow({
  organizationId,
  groupId,
  student,
  canRemove,
  onRemoved,
}: {
  organizationId: number;
  groupId: number;
  student: OrganizationStudent;
  canRemove: boolean;
  onRemoved: () => void;
}) {
  const remove = useMutation(removeStudentFromOrganizationGroup);

  return (
    <li className="border-b border-ink/15 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="min-w-0 truncate font-medium">{student.email}</span>
        <div className="flex shrink-0 items-baseline gap-5">
          <span className={`text-ink-soft ${MONO_LABEL}`}>№ {student.id}</span>
          {canRemove && (
            <button
              type="button"
              disabled={remove.isLoading}
              onClick={async () => {
                // 204 без тела — об успехе судим по флагу
                if (await remove.runOk(organizationId, groupId, student.id)) onRemoved();
              }}
              className={`${BUTTON_TEXT} disabled:cursor-not-allowed disabled:text-ink/40`}
            >
              {remove.isLoading ? 'Убираем…' : 'Убрать →'}
            </button>
          )}
        </div>
      </div>

      {remove.error && (
        <div className="mt-3">
          <FormError>{remove.error}</FormError>
        </div>
      )}
    </li>
  );
}

function AddStudentForm({
  organizationId,
  groupId,
  members,
  enrolled,
  onAdded,
}: {
  organizationId: number;
  groupId: number;
  members: OrganizationMember[] | null;
  enrolled: OrganizationStudent[];
  onAdded: () => void;
}) {
  const [picked, setPicked] = useState('');
  const [manualId, setManualId] = useState('');
  const add = useMutation(addStudentToOrganizationGroup);

  const enrolledIds = new Set(enrolled.map((student) => student.id));
  // В группу бэкенд пускает только активных участников с ролью student
  const candidates =
    members?.filter(
      (member) =>
        member.role === 'student' && member.is_active && !enrolledIds.has(member.user_id),
    ) ?? null;

  const isManual = candidates === null || picked === MANUAL;
  const studentId = isManual ? Number(manualId) : Number(picked);
  const isValid = Number.isInteger(studentId) && studentId > 0;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid) return;

    const enrollment = await add.run(organizationId, groupId, studentId);
    if (!enrollment) return;

    setPicked('');
    setManualId('');
    onAdded();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-9">
      {candidates !== null && (
        <Select
          index="01"
          label="Студент организации"
          required
          value={picked}
          onChange={(event) => setPicked(event.target.value)}
          placeholder={candidates.length === 0 ? 'Свободных студентов нет' : '—'}
          hint={
            <p className={`${MONO_LABEL} text-ink-soft`}>
              Список — активные участники с ролью «Студент»
            </p>
          }
        >
          {candidates.map((member) => (
            <option key={member.id} value={member.user_id}>
              {member.email} · № {member.user_id}
            </option>
          ))}
          <option value={MANUAL}>Другой — ввести номер</option>
        </Select>
      )}

      {isManual && (
        <Field
          index={candidates === null ? '01' : '02'}
          label="Номер аккаунта студента"
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          required
          placeholder="например 42"
          value={manualId}
          onChange={(event) => setManualId(event.target.value)}
          hint={
            candidates === null ? (
              <p className={`${MONO_LABEL} text-ink-soft`}>
                Состав организации виден только владельцу и администратору
              </p>
            ) : undefined
          }
        />
      )}

      {add.error && <FormError>{add.error}</FormError>}

      <ActionButton
        label="Добавить в группу"
        loadingLabel="Добавляем"
        isLoading={add.isLoading}
        disabled={!isValid}
      />
    </form>
  );
}
