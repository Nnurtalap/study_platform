'use client';

import Link from 'next/link';
import { useState } from 'react';
import { createOrganization, listMyOrganizations, type MyOrganization } from '@/api/organizations';
import { FormError } from '@/components/auth/AuthUI';
import { MONO_LABEL } from '@/components/ui/styles';
import { useMutation } from '@/hooks/useMutation';
import { useQuery } from '@/hooks/useQuery';
import { ActionButton, Field } from '../form';
import {
  Empty,
  Eyebrow,
  formatDate,
  Notice,
  PageTitle,
  RetryNotice,
  Section,
  SkeletonRows,
  Tag,
} from '../ui';
import { ROLE_LABELS, ROLE_MARKS } from './roles';

export default function OrganizationsIndex() {
  const { data, error, isLoading, reload } = useQuery('organizations', () => listMyOrganizations());

  const [name, setName] = useState('');
  const create = useMutation(createOrganization);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const organization = await create.run(name.trim());
    if (!organization) return;

    setName('');
    reload();
  }

  const organizations = data ?? [];

  return (
    <div className="auth-enter space-y-14">
      <header>
        <Eyebrow>04 / Организации</Eyebrow>
        <PageTitle>
          Организации<span className="text-signal">.</span>
        </PageTitle>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft">
          Организация объединяет преподавателей и студентов: роль внутри неё не зависит от роли
          аккаунта. Создавший организацию становится её владельцем.
        </p>
      </header>

      {error && data ? <RetryNotice error={error} onRetry={reload} /> : null}

      <Section
        index="01"
        title="Ваши организации"
        aside={data ? String(organizations.length).padStart(2, '0') : undefined}
      >
        {error && !data ? (
          <RetryNotice error={error} onRetry={reload} />
        ) : isLoading && !data ? (
          <SkeletonRows rows={2} />
        ) : organizations.length === 0 ? (
          <Empty title="Организаций пока нет">
            Создайте организацию ниже или попросите владельца добавить вас в существующую.
          </Empty>
        ) : (
          <ul>
            {organizations.map((organization) => (
              <OrganizationRow key={organization.id} organization={organization} />
            ))}
          </ul>
        )}
      </Section>

      <Section index="02" title="Новая организация">
        <form onSubmit={handleCreate} className="max-w-xl space-y-6">
          <Field
            index="01"
            label="Название"
            placeholder="Школа № 1"
            required
            maxLength={150}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />

          {create.error && <FormError>{create.error}</FormError>}

          <ActionButton
            label="Создать организацию"
            loadingLabel="Создаём"
            isLoading={create.isLoading}
            disabled={!name.trim()}
          />
        </form>
      </Section>

      <Notice mark="soft">
        Участники добавляются по номеру аккаунта: поиска по почте у API нет. Номер студент видит
        в своём разделе «Аккаунт».
      </Notice>
    </div>
  );
}

function OrganizationRow({ organization }: { organization: MyOrganization }) {
  const created = formatDate(organization.created_at);

  return (
    <li className="border-b border-ink/15">
      <Link
        href={`/organizations/${organization.id}`}
        className="group flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4 outline-none"
      >
        <div className="min-w-0">
          <p className="text-lg font-medium tracking-tight transition-colors group-hover:text-signal-deep group-focus-visible:text-signal-deep">
            {organization.name}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1">
            <Tag mark={ROLE_MARKS[organization.role]}>{ROLE_LABELS[organization.role]}</Tag>
            {created && <span className={`text-ink-soft ${MONO_LABEL}`}>с {created}</span>}
          </div>
        </div>
        <span className={`shrink-0 text-ink-soft ${MONO_LABEL}`}>№ {organization.id}</span>
      </Link>
    </li>
  );
}
