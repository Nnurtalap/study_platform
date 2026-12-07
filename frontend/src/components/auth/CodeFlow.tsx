'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { MONO_LABEL } from '@/components/ui/styles';
import { AuthHeading, AuthSuccess, AuthSwitch, FormError, SubmitButton } from './AuthUI';
import { CodeField, isCodeComplete } from './CodeField';
import { Field } from './Field';
import { NewPasswordFields } from './NewPasswordFields';
import { translateError } from './translateError';

// Повторная отправка кода раньше этого срока бэкендом игнорируется молча
// (CodeSettings.resend_seconds = 60), поэтому кнопку открываем по таймеру.
const RESEND_SECONDS = 60;

function Countdown({ until, onElapsed }: { until: number; onElapsed: () => void }) {
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil((until - Date.now()) / 1000)));

  useEffect(() => {
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) onElapsed();
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [until, onElapsed]);

  return (
    <p className={`${MONO_LABEL} text-ink-soft`}>
      Новый код можно запросить через {left} с
    </p>
  );
}

export type CodeFlowSuccess = {
  eyebrow: string;
  title: string;
  children: ReactNode;
  href: string;
  actionLabel: string;
};

export default function CodeFlow({
  index,
  eyebrow,
  emailTitle,
  emailIntro,
  emailAction,
  codeTitle,
  codeIntro,
  passwordLabel,
  initialEmail = '',
  startAtCode = false,
  requestCode,
  confirm,
  onConfirmed,
  success,
  footer,
}: {
  index: string;
  eyebrow: string;
  emailTitle: string;
  emailIntro: ReactNode;
  emailAction: string;
  codeTitle: string;
  codeIntro: ReactNode;
  passwordLabel?: string;
  initialEmail?: string;
  // Страницы «у меня уже есть код» открываются сразу на втором шаге
  startAtCode?: boolean;
  requestCode: (email: string) => Promise<unknown>;
  confirm: (email: string, code: string, password: string) => Promise<void>;
  // true — показать собственный экран успеха; false — переход уже сделан снаружи
  onConfirmed?: (email: string, password: string) => Promise<boolean>;
  success: CodeFlowSuccess;
  footer?: ReactNode;
}) {
  const [step, setStep] = useState<'email' | 'code' | 'done'>(
    startAtCode || initialEmail ? 'code' : 'email',
  );
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isConfirmTouched, setIsConfirmTouched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [isResent, setIsResent] = useState(false);

  const isMismatch = isConfirmTouched && confirmPassword !== password;

  async function handleRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await requestCode(email.trim());
      setResendAt(Date.now() + RESEND_SECONDS * 1000);
      setStep('code');
    } catch (err) {
      setError(translateError(err));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResend() {
    setError(null);
    setIsResent(false);
    setIsLoading(true);

    try {
      await requestCode(email.trim());
      setResendAt(Date.now() + RESEND_SECONDS * 1000);
      setIsResent(true);
    } catch (err) {
      setError(translateError(err));
    } finally {
      setIsLoading(false);
    }
  }

  async function handleConfirm(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setIsConfirmTouched(true);
      setError('Пароли не совпадают');
      return;
    }

    setIsLoading(true);

    try {
      await confirm(email.trim(), code, password);
    } catch (err) {
      setError(translateError(err));
      setIsLoading(false);
      return;
    }

    // Аккаунт уже изменён: шаг назад вернуть нельзя, код использован
    const shouldShowSuccess = onConfirmed ? await onConfirmed(email.trim(), password) : true;
    if (shouldShowSuccess) {
      setStep('done');
      setIsLoading(false);
    }
  }

  if (step === 'done') {
    return (
      <AuthSuccess
        eyebrow={success.eyebrow}
        title={success.title}
        href={success.href}
        actionLabel={success.actionLabel}
      >
        {success.children}
      </AuthSuccess>
    );
  }

  if (step === 'email') {
    return (
      <div key="email" className="auth-enter">
        <AuthHeading index={index} eyebrow={eyebrow} title={emailTitle}>
          {emailIntro}
        </AuthHeading>

        <form onSubmit={handleRequest} className="mt-12 space-y-9">
          <Field
            index="01"
            label="Почта"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder="name@example.com"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          {error && <FormError>{error}</FormError>}

          <SubmitButton isLoading={isLoading} label={emailAction} loadingLabel="Отправляем код" />
        </form>

        <AuthSwitch
          question="Код из письма уже есть?"
          label="Ввести код"
          onClick={() => {
            setError(null);
            setStep('code');
          }}
        />

        {footer}
      </div>
    );
  }

  return (
    <div key="code" className="auth-enter">
      <AuthHeading index={index} eyebrow={eyebrow} title={codeTitle}>
        {codeIntro}
      </AuthHeading>

      <form onSubmit={handleConfirm} className="mt-12 space-y-9">
        <Field
          index="01"
          label="Почта"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="name@example.com"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <CodeField
          index="02"
          value={code}
          onChange={setCode}
          hint={
            <div className="space-y-1">
              {isResent && (
                <p className={`${MONO_LABEL} text-ink-soft`}>Код отправлен повторно</p>
              )}
              {resendAt !== null ? (
                <Countdown until={resendAt} onElapsed={() => setResendAt(null)} />
              ) : (
                <p className={`${MONO_LABEL} text-ink-soft`}>Код действует 10 минут</p>
              )}
            </div>
          }
        />

        <NewPasswordFields
          indexes={['03', '04']}
          label={passwordLabel}
          password={password}
          confirm={confirmPassword}
          isMismatch={isMismatch}
          onPasswordChange={setPassword}
          onConfirmChange={setConfirmPassword}
          onConfirmBlur={() => setIsConfirmTouched(confirmPassword.length > 0)}
        />

        {error && <FormError>{error}</FormError>}

        <SubmitButton
          isLoading={isLoading}
          label="Подтвердить"
          loadingLabel="Проверяем код"
          disabled={!isCodeComplete(code) || password.length === 0}
        />
      </form>

      <p className="mt-12 flex flex-wrap items-baseline justify-between gap-2 border-t border-ink/15 pt-5 text-sm text-ink-soft">
        <span>Код не пришёл или устарел?</span>
        <button
          type="button"
          onClick={handleResend}
          disabled={isLoading || resendAt !== null || !email.trim()}
          className="cursor-pointer font-medium text-ink decoration-signal decoration-2 underline-offset-[6px] outline-none hover:underline focus-visible:underline disabled:cursor-not-allowed disabled:text-ink/40 disabled:no-underline"
        >
          Отправить новый код →
        </button>
      </p>

      {footer}
    </div>
  );
}
