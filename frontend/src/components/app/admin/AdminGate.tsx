'use client';

import { TextLink } from '@/components/auth/AuthUI';
import { useUser } from '../session';
import { Empty, Eyebrow } from '../ui';

// Как TeacherGate: настоящая проверка — get_users_router на бэкенде (403),
// здесь мы лишь не отправляем заведомо отклоняемые запросы.
export default function AdminGate({ children }: { children: React.ReactNode }) {
  const user = useUser();

  if (!user.is_superuser) {
    return (
      <div className="auth-enter space-y-8">
        <Eyebrow>403 / Доступ</Eyebrow>
        <Empty title="Раздел для суперпользователя">
          Управлять аккаунтами может только суперпользователь.{' '}
          <TextLink href="/dashboard">В кабинет →</TextLink>
        </Empty>
      </div>
    );
  }

  return <>{children}</>;
}
