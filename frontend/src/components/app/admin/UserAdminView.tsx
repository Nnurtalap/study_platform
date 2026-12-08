'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { User, UserRole } from '@/api/auth/types';
import { ApiError } from '@/api/config';
import { deleteUser, getUser, updateUser, type UserPatch } from '@/api/users';
import { FormError, TextLink } from '@/components/auth/AuthUI';
import { BUTTON_TEXT, MONO_LABEL } from '@/components/ui/styles';
import { useMutation } from '@/hooks/useMutation';
import { useQuery } from '@/hooks/useQuery';
import { ActionButton, Choice } from '../form';
import { useUser } from '../session';
import { Empty, Eyebrow, Notice, PageTitle, RetryNotice, Section, SkeletonRows, Tag } from '../ui';

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'student', label: 'Студент' },
  { value: 'teacher', label: 'Преподаватель' },
  { value: 'admin', label: 'Администратор' },
];

export default function UserAdminView({ id }: { id: number | null }) {
  const { data, error, isLoading, reload } = useQuery(id === null ? null : `admin-user:${id}`, () =>
    getUser(id!),
  );

  const isNotFound = id === null || (error instanceof ApiError && error.status === 404);

  return (
    <div className="auth-enter space-y-12">
      <Link
        href="/admin/users"
        className="group inline-flex items-baseline gap-2 text-sm font-medium outline-none hover:text-signal-deep focus-visible:text-signal-deep"
      >
        <span aria-hidden className="transition-transform duration-500 ease-swiss group-hover:-translate-x-1">
          ←
        </span>
        Все аккаунты
      </Link>

      {isNotFound ? (
        <Empty title="Пользователь не найден">
          Проверьте номер аккаунта. <TextLink href="/admin/users">Открыть другой →</TextLink>
        </Empty>
      ) : error && !data ? (
        <RetryNotice error={error} onRetry={reload} />
      ) : isLoading && !data ? (
        <SkeletonRows rows={3} />
      ) : data ? (
        <>
          {error ? <RetryNotice error={error} onRetry={reload} /> : null}
          {/* key: после сохранения форма берёт значения из свежего ответа */}
          <UserCard key={JSON.stringify(data)} user={data} onChanged={reload} />
        </>
      ) : null}
    </div>
  );
}

function UserCard({ user, onChanged }: { user: User; onChanged: () => void }) {
  const me = useUser();
  const isSelf = me.id === user.id;

  return (
    <>
      <header>
        <Eyebrow>Аккаунт № {user.id}</Eyebrow>
        <PageTitle>{user.email}</PageTitle>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
          {user.is_superuser && <Tag mark="ink">Суперпользователь</Tag>}
          <Tag mark={user.is_active ? 'cobalt' : 'signal'}>
            {user.is_active ? 'Активен' : 'Отключён'}
          </Tag>
          <Tag mark={user.is_verified ? 'cobalt' : 'ochre'}>
            {user.is_verified ? 'Почта подтверждена' : 'Почта не подтверждена'}
          </Tag>
        </div>
      </header>

      {isSelf && (
        <Notice mark="ochre">
          Это ваш аккаунт: отключить или удалить его отсюда нельзя.
        </Notice>
      )}

      <RoleSection user={user} onChanged={onChanged} />
      <StatusSection user={user} isSelf={isSelf} onChanged={onChanged} />
      {!isSelf && <DeleteSection user={user} />}
    </>
  );
}

function RoleSection({ user, onChanged }: { user: User; onChanged: () => void }) {
  const [role, setRole] = useState<UserRole>(user.role);
  const save = useMutation((patch: UserPatch) => updateUser(user.id, patch));

  return (
    <Section index="01" title="Роль на платформе">
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (await save.run({ role })) onChanged();
        }}
        className="space-y-8"
      >
        <Choice
          index="01"
          label="Роль"
          options={ROLE_OPTIONS}
          value={role}
          onChange={setRole}
          disabled={save.isLoading}
        />
        {user.is_superuser && (
          <p className="max-w-md text-sm leading-relaxed text-ink-soft">
            Суперпользователь получает доступ к разделам преподавателя независимо от роли.
          </p>
        )}
        {save.error && <FormError>{save.error}</FormError>}
        <ActionButton
          label="Сохранить роль"
          loadingLabel="Сохраняем"
          isLoading={save.isLoading}
          disabled={role === user.role}
        />
      </form>
    </Section>
  );
}

function StatusSection({
  user,
  isSelf,
  onChanged,
}: {
  user: User;
  isSelf: boolean;
  onChanged: () => void;
}) {
  const save = useMutation((patch: UserPatch) => updateUser(user.id, patch));

  async function toggle(patch: UserPatch) {
    if (await save.run(patch)) onChanged();
  }

  return (
    <Section index="02" title="Состояние аккаунта">
      <ul>
        <StatusRow
          title={user.is_active ? 'Аккаунт активен' : 'Аккаунт отключён'}
          description="Отключённый пользователь не может войти, а его токены перестают работать."
          action={user.is_active ? 'Отключить →' : 'Включить →'}
          disabled={isSelf || save.isLoading}
          onClick={() => toggle({ is_active: !user.is_active })}
        />
        <StatusRow
          title={user.is_verified ? 'Почта подтверждена' : 'Почта не подтверждена'}
          description="Без подтверждённой почты вход закрыт. Подтвердить вручную можно, если письмо с кодом не доходит."
          action={user.is_verified ? 'Снять подтверждение →' : 'Подтвердить →'}
          disabled={isSelf || save.isLoading}
          onClick={() => toggle({ is_verified: !user.is_verified })}
        />
      </ul>
      {save.error && (
        <div className="mt-4">
          <FormError>{save.error}</FormError>
        </div>
      )}
    </Section>
  );
}

function StatusRow({
  title,
  description,
  action,
  disabled,
  onClick,
}: {
  title: string;
  description: string;
  action: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-ink/15 py-4">
      <div className="min-w-0">
        <p className="font-medium">{title}</p>
        <p className="mt-1 max-w-md text-sm leading-relaxed text-ink-soft">{description}</p>
      </div>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`${BUTTON_TEXT} disabled:cursor-not-allowed disabled:opacity-40`}
      >
        {action}
      </button>
    </li>
  );
}

function DeleteSection({ user }: { user: User }) {
  const router = useRouter();
  const [isConfirming, setIsConfirming] = useState(false);
  const remove = useMutation(() => deleteUser(user.id));

  return (
    <Section index="03" title="Удаление">
      {isConfirming ? (
        <div className="space-y-5">
          <p className="max-w-md text-sm leading-relaxed">
            Удалить аккаунт <span className="font-medium">{user.email}</span>? Это нельзя отменить.
          </p>
          {remove.error && <FormError>{remove.error}</FormError>}
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            <ActionButton
              type="button"
              label="Удалить навсегда"
              loadingLabel="Удаляем"
              isLoading={remove.isLoading}
              onClick={async () => {
                if (await remove.runOk()) router.replace('/admin/users');
              }}
            />
            <button
              type="button"
              onClick={() => {
                remove.reset();
                setIsConfirming(false);
              }}
              disabled={remove.isLoading}
              className={BUTTON_TEXT}
            >
              Отмена
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <p className={`text-ink-soft ${MONO_LABEL}`}>Чаще достаточно отключить аккаунт</p>
          <button type="button" onClick={() => setIsConfirming(true)} className={BUTTON_TEXT}>
            Удалить аккаунт →
          </button>
        </div>
      )}
    </Section>
  );
}
