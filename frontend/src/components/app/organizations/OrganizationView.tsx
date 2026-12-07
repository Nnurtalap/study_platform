'use client';

import Link from 'next/link';
import { ApiError } from '@/api/config';
import {
  listMembers,
  listMyOrganizations,
  listOrganizationGroups,
  type MyOrganization,
  type OrganizationGroup,
  type OrganizationMember,
} from '@/api/organizations';
import { TextLink } from '@/components/auth/AuthUI';
import { MONO_LABEL } from '@/components/ui/styles';
import { useQuery } from '@/hooks/useQuery';
import { useUser } from '../session';
import { Empty, Eyebrow, PageTitle, plural, RetryNotice, Section, SkeletonRows, Tag } from '../ui';
import GroupForm from './GroupForm';
import MembersSection from './MembersSection';
import { canListMembers, canManageGroups, ROLE_LABELS, ROLE_MARKS } from './roles';

type Loaded = {
  organization: MyOrganization;
  groups: OrganizationGroup[];
  // null — список недоступен для этой роли, а не «пустой»
  members: OrganizationMember[] | null;
};

// У бэкенда нет GET /organizations/{id}: свою роль и название берём из списка
// организаций, в которых вы состоите.
async function loadOrganization(id: number): Promise<Loaded> {
  const organizations = await listMyOrganizations();
  const organization = organizations.find((item) => item.id === id);

  if (!organization) {
    throw new ApiError(404, 'Organization not found', 'Организация не найдена');
  }

  const [groups, members] = await Promise.all([
    listOrganizationGroups(id),
    canListMembers(organization.role) ? listMembers(id) : Promise.resolve(null),
  ]);

  return { organization, groups, members };
}

export default function OrganizationView({ id }: { id: number | null }) {
  const { data, error, isLoading, reload } = useQuery(
    id === null ? null : `organization:${id}`,
    () => loadOrganization(id!),
  );

  const isNotFound = id === null || (error instanceof ApiError && error.status === 404);

  return (
    <div className="auth-enter space-y-12">
      <Link
        href="/organizations"
        className="group inline-flex items-baseline gap-2 text-sm font-medium outline-none hover:text-signal-deep focus-visible:text-signal-deep"
      >
        <span aria-hidden className="transition-transform duration-500 ease-swiss group-hover:-translate-x-1">
          ←
        </span>
        Все организации
      </Link>

      {isNotFound ? (
        <Empty title="Организация не найдена">
          Возможно, номер неверен или вас исключили из состава.{' '}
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
  const user = useUser();
  const { organization, groups, members } = data;
  const role = organization.role;

  // Преподаватель может создать группу только с собой в роли учителя,
  // владелец и администратор выбирают учителя из состава организации
  const teacherOptions =
    members?.filter((member) => member.is_active && member.role !== 'student') ?? null;

  return (
    <>
      {refreshError ? <RetryNotice error={refreshError} onRetry={onRefresh} /> : null}

      <header>
        <Eyebrow>Организация № {organization.id}</Eyebrow>
        <PageTitle>{organization.name}</PageTitle>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Tag mark={ROLE_MARKS[role]}>Ваша роль: {ROLE_LABELS[role]}</Tag>
          <span className={`text-ink-soft ${MONO_LABEL}`}>
            {groups.length} {plural(groups.length, 'группа', 'группы', 'групп')}
          </span>
        </div>
      </header>

      {members !== null && (
        <MembersSection
          organizationId={organization.id}
          role={role}
          currentUserId={user.id}
          members={members}
          onChanged={onRefresh}
        />
      )}

      <Section
        index={members !== null ? '03' : '01'}
        title={role === 'teacher' ? 'Ваши группы' : 'Группы организации'}
        aside={String(groups.length).padStart(2, '0')}
      >
        {groups.length === 0 ? (
          <Empty title="Групп пока нет">
            {canManageGroups(role)
              ? 'Создайте группу ниже и добавьте в неё студентов организации.'
              : 'Группы создают преподаватели и администраторы организации.'}
          </Empty>
        ) : (
          <ul>
            {groups.map((group) => (
              <li key={group.id} className="border-b border-ink/15">
                <Link
                  href={`/organizations/${organization.id}/groups/${group.id}`}
                  className="group flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4 outline-none"
                >
                  <span className="min-w-0 text-lg font-medium tracking-tight transition-colors group-hover:text-signal-deep group-focus-visible:text-signal-deep">
                    {group.name}
                  </span>
                  <span className={`shrink-0 text-ink-soft ${MONO_LABEL}`}>
                    № {group.id} · преподаватель № {group.teacher_id}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {canManageGroups(role) && (
        <Section index={members !== null ? '04' : '02'} title="Новая группа">
          <GroupForm
            organizationId={organization.id}
            role={role}
            currentUserId={user.id}
            teacherOptions={teacherOptions}
            onCreated={onRefresh}
          />
        </Section>
      )}
    </>
  );
}
