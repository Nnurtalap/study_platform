'use client';

import { TextLink } from '@/components/auth/AuthUI';
import { isTeacherUser, useUser } from './session';
import StudentOverview from './StudentOverview';
import TeacherOverview from './TeacherOverview';
import { Empty, Eyebrow, Notice, PageTitle } from './ui';

export default function Dashboard() {
  const user = useUser();
  const name = user.email.split('@')[0];
  const isTeacher = isTeacherUser(user);
  const isStudent = user.role === 'student' && !isTeacher;

  return (
    <div className="auth-enter space-y-14">
      <header>
        <Eyebrow>00 / Кабинет</Eyebrow>
        <PageTitle>
          Привет, {name}
          <span className="text-signal">.</span>
        </PageTitle>
        <p className="mt-5 max-w-md text-base leading-relaxed text-ink-soft">
          {isTeacher
            ? 'Соберите тест из заданий и назначьте его группе или студенту.'
            : 'Здесь собраны тесты, которые вам назначили.'}
        </p>
      </header>

      {isTeacher && <TeacherOverview />}
      {isStudent && <StudentOverview />}
      {!isTeacher && !isStudent && (
        <Empty title="Отдельного раздела для этой роли нет">
          Доступны организации: в них роль выдаётся отдельно от роли аккаунта.{' '}
          <TextLink href="/organizations">К организациям →</TextLink>
        </Empty>
      )}

      <Notice mark="soft">
        <span>Организации объединяют преподавателей и студентов, группы и назначения.</span>
        <TextLink href="/organizations">Открыть →</TextLink>
      </Notice>
    </div>
  );
}
