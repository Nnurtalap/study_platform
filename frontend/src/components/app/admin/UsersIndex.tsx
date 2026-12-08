'use client';

import { OpenByIdForm } from '../teacher/recent';
import { Eyebrow, Notice, PageTitle, Section } from '../ui';

export default function UsersIndex() {
  return (
    <div className="auth-enter space-y-12">
      <header>
        <Eyebrow>Админ / Пользователи</Eyebrow>
        <PageTitle>Аккаунты</PageTitle>
        <p className="mt-5 max-w-md text-base leading-relaxed text-ink-soft">
          После регистрации у каждого аккаунта роль «Студент». Здесь её можно сменить, например
          выдать права преподавателя.
        </p>
      </header>

      <Section index="01" title="Открыть по номеру">
        <OpenByIdForm label="Номер аккаунта" hrefPrefix="/admin/users" />
      </Section>

      <Notice mark="ochre">
        Списка пользователей у API нет. Номер аккаунта человек видит у себя в разделе «Аккаунт».
      </Notice>
    </div>
  );
}
