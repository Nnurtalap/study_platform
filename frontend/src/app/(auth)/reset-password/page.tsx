import type { Metadata } from 'next';
import ForgotPassword from '@/components/auth/ForgotPassword';

export const metadata: Metadata = {
  title: 'Новый пароль',
};

// Страница для тех, у кого код уже на руках: открывается сразу на вводе кода.
// Почту можно передать в ссылке, чтобы не вводить её второй раз.
export default async function ResetPasswordPage({
  searchParams,
}: PageProps<'/reset-password'>) {
  const { email } = await searchParams;

  return (
    <ForgotPassword initialEmail={typeof email === 'string' ? email : undefined} startAtCode />
  );
}
