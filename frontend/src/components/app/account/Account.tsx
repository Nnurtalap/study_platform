'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  changePassword,
  confirmEmailChange,
  MAX_PASSWORD_LENGTH,
  requestEmailChange,
} from '@/api/auth/auth';
import { clearAccessToken } from '@/api/auth/token';
import { FormError } from '@/components/auth/AuthUI';
import { CodeField, isCodeComplete } from '@/components/auth/CodeField';
import { NewPasswordFields } from '@/components/auth/NewPasswordFields';
import { BUTTON_TEXT, MONO_LABEL } from '@/components/ui/styles';
import { useMutation } from '@/hooks/useMutation';
import { ActionButton, Field } from '../form';
import { useUser } from '../session';
import { Eyebrow, Notice, PageTitle, Section } from '../ui';

// Смена пароля и почты отзывает все токены (invalidate_credentials),
// поэтому после успеха остаётся только заново войти.
function Finished({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();

  return (
    <div className="space-y-5">
      <Notice mark="ink">
        <span>{title}</span>
      </Notice>
      <p className="max-w-xl text-sm leading-relaxed text-ink-soft">{children}</p>
      <ActionButton
        type="button"
        label="Войти заново"
        loadingLabel="Переходим"
        isLoading={false}
        onClick={() => {
          clearAccessToken();
          router.replace('/login');
        }}
      />
    </div>
  );
}

function CurrentPasswordField({ index, value, onChange }: { index: string; value: string; onChange: (value: string) => void }) {
  return (
    <Field
      index={index}
      label="Текущий пароль"
      type="password"
      name="current-password"
      autoComplete="current-password"
      placeholder="••••••••••••"
      required
      maxLength={MAX_PASSWORD_LENGTH}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function ChangePasswordForm() {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [isConfirmTouched, setIsConfirmTouched] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [mismatch, setMismatch] = useState<string | null>(null);
  const change = useMutation(changePassword);

  const isMismatch = isConfirmTouched && confirm !== password;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (password !== confirm) {
      setIsConfirmTouched(true);
      setMismatch('Пароли не совпадают');
      return;
    }

    setMismatch(null);
    // 204 без тела: об успехе судим по флагу, а не по возвращённому значению
    if (await change.runOk(current, password)) setIsDone(true);
  }

  if (isDone) {
    return (
      <Finished title="Пароль изменён">
        Все сессии на всех устройствах завершены — войдите с новым паролем.
      </Finished>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-9">
      <CurrentPasswordField index="01" value={current} onChange={setCurrent} />
      <NewPasswordFields
        indexes={['02', '03']}
        label="Новый пароль"
        password={password}
        confirm={confirm}
        isMismatch={isMismatch}
        onPasswordChange={setPassword}
        onConfirmChange={setConfirm}
        onConfirmBlur={() => setIsConfirmTouched(confirm.length > 0)}
      />

      {(mismatch ?? change.error) && <FormError>{mismatch ?? change.error}</FormError>}

      <ActionButton
        label="Сменить пароль"
        loadingLabel="Сохраняем"
        isLoading={change.isLoading}
        disabled={!current || !password}
      />
    </form>
  );
}

function ChangeEmailForm() {
  const user = useUser();
  const [step, setStep] = useState<'request' | 'confirm' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [current, setCurrent] = useState('');
  const [code, setCode] = useState('');

  const request = useMutation(requestEmailChange);
  const confirm = useMutation(confirmEmailChange);

  async function handleRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await request.run(email.trim(), current);
    if (result) setStep('confirm');
  }

  async function handleConfirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await confirm.runOk(email.trim(), code, current)) setStep('done');
  }

  if (step === 'done') {
    return (
      <Finished title="Почта изменена">
        Новый адрес подтверждён, все сессии завершены — войдите с почтой {email.trim()}.
      </Finished>
    );
  }

  if (step === 'confirm') {
    return (
      <form onSubmit={handleConfirm} className="max-w-xl space-y-9">
        <Notice mark="cobalt">
          <span>
            Если адрес {email.trim()} свободен, на него отправлен код. Текущий пароль нужен ещё раз.
          </span>
        </Notice>

        <CodeField index="01" value={code} onChange={setCode} />
        <CurrentPasswordField index="02" value={current} onChange={setCurrent} />

        {confirm.error && <FormError>{confirm.error}</FormError>}

        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <ActionButton
            label="Подтвердить почту"
            loadingLabel="Проверяем код"
            isLoading={confirm.isLoading}
            disabled={!isCodeComplete(code) || !current}
          />
          <button
            type="button"
            onClick={() => {
              setCode('');
              confirm.reset();
              setStep('request');
            }}
            className="cursor-pointer text-sm font-medium text-ink-soft outline-none hover:text-ink focus-visible:text-ink"
          >
            ← Изменить адрес
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleRequest} className="max-w-xl space-y-9">
      <Field
        index="01"
        label="Новая почта"
        type="email"
        name="new-email"
        autoComplete="email"
        inputMode="email"
        placeholder="name@example.com"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        hint={<p className={`${MONO_LABEL} text-ink-soft`}>Текущая — {user.email}</p>}
      />
      <CurrentPasswordField index="02" value={current} onChange={setCurrent} />

      {request.error && <FormError>{request.error}</FormError>}

      <ActionButton
        label="Отправить код"
        loadingLabel="Отправляем"
        isLoading={request.isLoading}
        disabled={!email.trim() || !current}
      />
    </form>
  );
}

const ROLE_LABELS = {
  student: 'Студент',
  teacher: 'Преподаватель',
  admin: 'Администратор',
} as const;

export default function Account() {
  const user = useUser();

  return (
    <div className="auth-enter space-y-14">
      <header>
        <Eyebrow>05 / Аккаунт</Eyebrow>
        <PageTitle>
          Аккаунт<span className="text-signal">.</span>
        </PageTitle>
        <p className={`mt-5 text-ink-soft ${MONO_LABEL}`}>
          № {user.id} · {user.email} ·{' '}
          {user.is_superuser ? 'Суперпользователь' : ROLE_LABELS[user.role]}
        </p>
      </header>

      <Notice mark="cobalt">
        <span>
          Номер аккаунта — <span className="font-medium tabular-nums">{user.id}</span>. Сообщите его
          владельцу организации, чтобы вас добавили.
        </span>
        <CopyIdButton id={user.id} />
      </Notice>

      <div className="grid gap-14 lg:grid-cols-2 lg:gap-x-12">
        <Section index="01" title="Смена пароля">
          <ChangePasswordForm />
        </Section>

        <Section index="02" title="Смена почты">
          <ChangeEmailForm />
        </Section>
      </div>

      <Notice mark="soft">
        Пароль проверяется по базам утечек, поэтому слишком простой или ранее скомпрометированный
        пароль бэкенд отклонит.
      </Notice>
    </div>
  );
}

function CopyIdButton({ id }: { id: number }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(String(id));
      setState('copied');
    } catch {
      // Clipboard API недоступен вне https или без разрешения — номер виден рядом
      setState('failed');
    }
  }

  return (
    <button type="button" onClick={copy} className={BUTTON_TEXT} aria-live="polite">
      {state === 'copied' ? 'Скопировано' : state === 'failed' ? 'Не удалось скопировать' : 'Скопировать номер →'}
    </button>
  );
}
