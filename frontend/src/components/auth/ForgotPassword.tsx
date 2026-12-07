'use client';

import { requestResetCode, resetPassword } from '@/api/auth/auth';
import { clearAccessToken } from '@/api/auth/token';
import { AuthSwitch } from './AuthUI';
import CodeFlow from './CodeFlow';

export default function ForgotPassword({
  initialEmail,
  startAtCode,
}: {
  initialEmail?: string;
  startAtCode?: boolean;
}) {
  return (
    <CodeFlow
      index="03"
      eyebrow="Восстановление"
      emailTitle="Забыли пароль?"
      emailIntro="Укажите почту аккаунта — пришлём код на шесть цифр, по нему можно задать новый пароль."
      emailAction="Получить код"
      codeTitle="Задайте новый пароль"
      codeIntro="Введите код из письма и новый пароль. Все активные сессии будут завершены на всех устройствах."
      passwordLabel="Новый пароль"
      initialEmail={initialEmail}
      startAtCode={startAtCode}
      requestCode={requestResetCode}
      confirm={resetPassword}
      onConfirmed={async () => {
        // Бэкенд отзывает все токены после сброса — локальный тоже больше не действует
        clearAccessToken();
        return true;
      }}
      success={{
        eyebrow: 'Пароль изменён',
        title: 'Пароль обновлён.',
        href: '/login',
        actionLabel: 'Войти',
        children: 'Все прежние сессии завершены. Войдите с новым паролем.',
      }}
      footer={<AuthSwitch question="Вспомнили пароль?" href="/login" label="Войти" />}
    />
  );
}
