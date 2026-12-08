'use client';

import { useState } from 'react';
import {
  addMember,
  updateMemberRole,
  updateMemberStatus,
  type AssignableRole,
  type InviteRole,
  type OrganizationMember,
  type OrganizationRole,
} from '@/api/organizations';
import { FormError } from '@/components/auth/AuthUI';
import { BUTTON_TEXT, MONO_LABEL } from '@/components/ui/styles';
import { useMutation } from '@/hooks/useMutation';
import { ActionButton, Field, Select } from '../form';
import { Empty, formatDate, plural, Section, Tag } from '../ui';
import { canManage, ROLE_LABELS, ROLE_MARKS } from './roles';

const ASSIGNABLE: AssignableRole[] = ['admin', 'teacher', 'student'];
const INVITE_ROLES: InviteRole[] = ['student', 'teacher'];

// Повторяет проверки update_organization_member_status: себя и владельца
// отключить нельзя, администратор распоряжается только учителями и студентами.
function canEditStatus(
  actorRole: OrganizationRole,
  currentUserId: number,
  member: OrganizationMember,
): boolean {
  if (!canManage(actorRole)) return false;
  if (member.user_id === currentUserId || member.role === 'owner') return false;
  if (actorRole === 'admin' && member.role !== 'teacher' && member.role !== 'student') return false;
  return true;
}

// Роль меняет только владелец, и только не себе и не другому владельцу
function canEditRole(
  actorRole: OrganizationRole,
  currentUserId: number,
  member: OrganizationMember,
): boolean {
  return actorRole === 'owner' && member.user_id !== currentUserId && member.role !== 'owner';
}

export default function MembersSection({
  organizationId,
  role,
  currentUserId,
  members,
  onChanged,
}: {
  organizationId: number;
  role: OrganizationRole;
  currentUserId: number;
  members: OrganizationMember[];
  onChanged: () => void;
}) {
  const active = members.filter((member) => member.is_active).length;

  return (
    <>
      <Section index="01" title="Состав" aside={String(members.length).padStart(2, '0')}>
        {members.length === 0 ? (
          <Empty title="В организации никого нет">
            Добавьте участника по номеру аккаунта ниже.
          </Empty>
        ) : (
          <>
            <p className={`mb-5 text-ink-soft ${MONO_LABEL}`}>
              {active} {plural(active, 'активный', 'активных', 'активных')} из {members.length}
            </p>
            <ul>
              {members.map((member) => (
                <MemberRow
                  key={member.id}
                  organizationId={organizationId}
                  actorRole={role}
                  currentUserId={currentUserId}
                  member={member}
                  onChanged={onChanged}
                />
              ))}
            </ul>
          </>
        )}
      </Section>

      {canManage(role) && (
        <Section index="02" title="Добавить участника">
          <AddMemberForm organizationId={organizationId} onAdded={onChanged} />
        </Section>
      )}
    </>
  );
}

function MemberRow({
  organizationId,
  actorRole,
  currentUserId,
  member,
  onChanged,
}: {
  organizationId: number;
  actorRole: OrganizationRole;
  currentUserId: number;
  member: OrganizationMember;
  onChanged: () => void;
}) {
  const status = useMutation(updateMemberStatus);
  const memberRole = useMutation(updateMemberRole);

  const joined = formatDate(member.joined_at);
  const isSelf = member.user_id === currentUserId;
  const mayEditStatus = canEditStatus(actorRole, currentUserId, member);
  const mayEditRole = canEditRole(actorRole, currentUserId, member);
  const error = status.error ?? memberRole.error;

  return (
    <li className="border-b border-ink/15 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <p className="min-w-0 truncate font-medium">
            {member.email}
            {isSelf && <span className="ml-3 text-sm text-ink-soft">— это вы</span>}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1">
            <Tag mark={ROLE_MARKS[member.role]}>{ROLE_LABELS[member.role]}</Tag>
            {!member.is_active && <Tag mark="signal">Отключён</Tag>}
            <span className={`text-ink-soft ${MONO_LABEL}`}>
              аккаунт № {member.user_id}
              {joined && ` · с ${joined}`}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2">
          {mayEditRole && (
            <label className={`flex items-center gap-2 text-ink-soft ${MONO_LABEL}`}>
              Роль
              <select
                value={member.role}
                disabled={memberRole.isLoading}
                onChange={async (event) => {
                  const next = event.target.value as AssignableRole;
                  if (next === member.role) return;
                  const result = await memberRole.run(organizationId, member.id, next);
                  if (result) onChanged();
                }}
                className="cursor-pointer appearance-none border-b-2 border-ink bg-transparent py-1 pr-5 text-sm tracking-tight text-ink outline-none disabled:cursor-not-allowed disabled:text-ink/40"
              >
                {ASSIGNABLE.map((value) => (
                  <option key={value} value={value}>
                    {ROLE_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>
          )}

          {mayEditStatus && (
            <button
              type="button"
              disabled={status.isLoading}
              onClick={async () => {
                const result = await status.run(organizationId, member.id, !member.is_active);
                if (result) onChanged();
              }}
              className={`${BUTTON_TEXT} disabled:cursor-not-allowed disabled:text-ink/40`}
            >
              {status.isLoading
                ? 'Сохраняем…'
                : member.is_active
                  ? 'Отключить →'
                  : 'Включить →'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-3">
          <FormError>{error}</FormError>
        </div>
      )}
    </li>
  );
}

function AddMemberForm({
  organizationId,
  onAdded,
}: {
  organizationId: number;
  onAdded: () => void;
}) {
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState<InviteRole>('student');
  const add = useMutation(addMember);

  const id = Number(userId);
  const isValid = Number.isInteger(id) && id > 0;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid) return;

    const member = await add.run(organizationId, id, role);
    if (!member) return;

    setUserId('');
    onAdded();
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-9">
      <Field
        index="01"
        label="Номер аккаунта"
        type="number"
        min={1}
        step={1}
        inputMode="numeric"
        required
        placeholder="например 42"
        value={userId}
        onChange={(event) => setUserId(event.target.value)}
        hint={
          <p className={`${MONO_LABEL} text-ink-soft`}>
            Номер человек видит у себя в разделе «Аккаунт». Аккаунт должен быть активен и с
            подтверждённой почтой
          </p>
        }
      />

      <Select
        index="02"
        label="Роль в организации"
        required
        value={role}
        onChange={(event) => setRole(event.target.value as InviteRole)}
        placeholder="—"
      >
        {INVITE_ROLES.map((value) => (
          <option key={value} value={value}>
            {ROLE_LABELS[value]}
          </option>
        ))}
      </Select>

      {add.error && <FormError>{add.error}</FormError>}

      <ActionButton
        label="Добавить"
        loadingLabel="Добавляем"
        isLoading={add.isLoading}
        disabled={!isValid}
      />
    </form>
  );
}
