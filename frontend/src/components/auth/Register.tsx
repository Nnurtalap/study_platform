'use client';

import { confirmRegistration, login, requestRegisterCode } from '@/api/auth/auth';
import { setAccessToken } from '@/api/auth/token';
import { useRouter } from 'next/navigation';
import { AuthSwitch } from './AuthUI';
import CodeFlow from './CodeFlow';

export default function Register({
  initialEmail,
  startAtCode,
}: {
  initialEmail?: string;
  startAtCode?: boolean;
}) {
  const router = useRouter();

  // Регистрация в два шага: сначала код на почту, затем код вместе с паролем.
  // Пароль на первом шаге бэкенд не принимает (EmailRequest, extra='forbid'),
  // а аккаунт создаётся только на втором — при успешной проверке кода.
  return (
    <CodeFlow
      index="02"
      eyebrow="Регистрация"
      emailTitle="Новый аккаунт"
      emailIntro={
        <>
          Укажите почту — пришлём код на шесть цифр. Пароль придумаете на следующем шаге.
          Новый аккаунт получает роль студента.
        </>
      }
      emailAction="Получить код"
      codeTitle="Подтвердите почту"
      codeIntro={
        <>
          Введите код из письма и придумайте пароль — на этом шаге аккаунт будет создан.
          Если аккаунт с такой почтой уже подтверждён, код не придёт: войдите или восстановите
          пароль.
        </>
      }
      initialEmail={initialEmail}
      startAtCode={startAtCode}
      requestCode={requestRegisterCode}
      confirm={confirmRegistration}
      onConfirmed={async (email, password) => {
        // Аккаунт уже создан и подтверждён — входим сразу, чтобы не вводить всё заново
        try {
          const { access_token } = await login(email, password);
          setAccessToken(access_token);
          router.replace('/dashboard');
          return false;
        } catch {
          return true;
        }
      }}
      success={{
        eyebrow: 'Готово',
        title: 'Аккаунт создан.',
        href: '/login',
        actionLabel: 'Перейти ко входу',
        children: 'Почта подтверждена — войдите с новым паролем.',
      }}
      footer={<AuthSwitch question="Уже есть аккаунт?" href="/login" label="Войти" />}
    />
  );
}
