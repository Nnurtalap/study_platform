import type { Metadata } from 'next';
import Register from '@/components/auth/Register';

export const metadata: Metadata = {
  title: 'Подтверждение почты',
};

// Регистрация завершается кодом из письма. Если вкладка с формой закрыта,
// этот адрес открывает тот же шаг: почта, код и пароль.
export default async function VerifyPage({ searchParams }: PageProps<'/verify'>) {
  const { email } = await searchParams;

  return <Register initialEmail={typeof email === 'string' ? email : undefined} startAtCode />;
}
