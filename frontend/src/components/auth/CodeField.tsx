'use client';

import { CODE_LENGTH, CODE_PATTERN } from '@/api/auth/auth';
import { MONO_LABEL } from '@/components/ui/styles';
import { Field } from './Field';

const COMPLETE = new RegExp(`^${CODE_PATTERN}$`);

export function isCodeComplete(code: string): boolean {
  return COMPLETE.test(code);
}

// Код из письма — ровно шесть цифр (core/authentication/code_security.new_code).
// Нецифры срезаем на вводе, иначе вставка кода из письма с пробелами даёт 422.
export function sanitizeCode(value: string): string {
  return value.replace(/\D/g, '').slice(0, CODE_LENGTH);
}

export function CodeField({
  index,
  value,
  onChange,
  hint,
}: {
  index: string;
  value: string;
  onChange: (value: string) => void;
  hint?: React.ReactNode;
}) {
  return (
    <Field
      index={index}
      label={`Код из письма (${CODE_LENGTH} цифр)`}
      name="code"
      inputMode="numeric"
      autoComplete="one-time-code"
      autoCapitalize="off"
      spellCheck={false}
      pattern={CODE_PATTERN}
      maxLength={CODE_LENGTH}
      placeholder="000000"
      required
      value={value}
      onChange={(event) => onChange(sanitizeCode(event.target.value))}
      hint={hint ?? <p className={`${MONO_LABEL} text-ink-soft`}>Код действует 10 минут</p>}
    />
  );
}
